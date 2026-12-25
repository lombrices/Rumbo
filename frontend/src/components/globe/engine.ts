import type { GlobeFrame } from "@/lib/globe/frames";
import {
  angleBetween,
  type GeoPoint,
  normalize,
  toPoint,
  toVector,
  type Vector,
  wrapLongitude,
} from "@/lib/globe/geo";
import { centerOf, type GlobeGeometry, sizeOf } from "./geometry";
import { countryAt, type GlobeScene, paintGlobe } from "./painter";
import { GlobeProjection, type GlobeView } from "./projection";

/** Adónde mira el globo y cuánto se ha acercado. Con zoom 1 se ve entero. */
export interface GlobeCamera extends GeoPoint {
  zoom: number;
}

/** Lo que el globo recuerda aunque la página se oculte y se vuelva a mostrar. */
export interface GlobeMemory {
  /** `null` hasta que mira a algún lado por primera vez. */
  camera: GlobeCamera | null;
  /** Lo que debe mostrar. `null` si después lo movieron a mano. */
  target: GlobeTarget | null;
}

/** Un lugar al que volar: una zona o uno o más países. */
export type GlobeTarget = { frame: GlobeFrame } | { countryIds: string[] };

export interface GlobeHandlers {
  /** Tocaron un país. Sin esto los países no se pueden tocar. */
  onSelect?: (isoAlpha3: string) => void;
  /** Giraron el globo a mano; `isoAlpha3` es el país que quedó más al centro. */
  onTurn?: (isoAlpha3: string) => void;
}

/** Si se puede acercar o alejar más. */
export interface ZoomLimits {
  canZoomIn: boolean;
  canZoomOut: boolean;
}

interface Elements {
  canvas: HTMLCanvasElement;
  /** El espacio libre para el globo. */
  window: HTMLElement;
  /** El círculo que ocupa el globo con zoom 1. */
  spot: HTMLElement;
}

interface Layout {
  width: number;
  height: number;
  x: number;
  y: number;
  radius: number;
  /** Píxeles alrededor del centro que nada tapa. */
  clearance: number;
  /** Radio con el que el globo llena todo lo que se ve. */
  fill: number;
}

interface Flight {
  start: number;
  duration: number;
  from: GlobeCamera;
  to: GlobeCamera;
  /** Grados que hay que girar, por el lado más corto. */
  turn: number;
  /** Cuánto se aleja a mitad de camino: 1 es nada. */
  dip: number;
}

const MAX_ZOOM = 12;
const MAX_LATITUDE = 85;
/** Los paneles tienen las esquinas redondeadas: detrás de ellas también se ve el globo. */
const CORNER_PX = 40;
/** Un país chico se muestra con al menos estos grados a la redonda, para ver dónde queda. */
const MIN_COUNTRY_RADIUS = 12;
const FLIGHT_MS = 850;
const LANDING_DELAY_MS = 250;
const LAYOUT_MS = 350;
const REVEAL_MS = 700;
/** Lo que se puede mover el dedo sin que deje de ser un toque. */
const TAP_TOLERANCE_PX = { mouse: 5, touch: 12 };
/** Parte de la velocidad que le queda al globo después de cada milisegundo suelto. */
const FRICTION = 0.9957;
/** Grados por milisegundo con que puede salir girando: un impulso fuerte no llega a un tercio de vuelta. */
const MAX_SPIN = 0.45;

/** Mueve y dibuja el globo sobre un lienzo. Solo dibuja cuando algo cambia. */
export class GlobeEngine {
  private readonly context: CanvasRenderingContext2D;
  private readonly listeners = new AbortController();
  private readonly resize = new ResizeObserver(() => this.measure());
  private projection: GlobeProjection | null = null;
  private scene: GlobeScene = { countries: [], tones: {}, countryTone: "known", landTone: "known" };
  private handlers: GlobeHandlers = {};
  /** En una página que se desplaza, la rueda y el dedo hacia arriba o abajo son de la página. */
  private inPage = false;

  private layout: Layout | null = null;
  private layoutChange: { start: number; from: Layout } | null = null;
  private flight: Flight | null = null;
  private spin: { longitude: number; latitude: number; last: number } | null = null;
  private revealStart: number | null = null;
  private reveal = 1;
  private frame = 0;

  private readonly pointers = new Map<number, { x: number; y: number }>();
  private drag = { startX: 0, startY: 0, moved: false, time: 0, longitude: 0, latitude: 0 };
  private hoveredId: string | null = null;
  private limits: ZoomLimits = { canZoomIn: true, canZoomOut: false };

  constructor(
    private readonly elements: Elements,
    private readonly memory: GlobeMemory,
    private readonly onZoomLimits: (limits: ZoomLimits) => void,
  ) {
    const { canvas, window: free, spot } = elements;
    this.context = canvas.getContext("2d")!;
    for (const element of [canvas, free, spot]) this.resize.observe(element);
  }

  /** Recién con las formas: si lo giraran antes, ya no volaría adonde debe mirar. */
  private listen() {
    const { canvas } = this.elements;
    const { signal } = this.listeners;
    canvas.addEventListener("pointerdown", this.onPointerDown, { signal });
    canvas.addEventListener("pointermove", this.onPointerMove, { signal });
    canvas.addEventListener("pointerup", this.onPointerUp, { signal });
    canvas.addEventListener("pointercancel", this.onPointerCancel, { signal });
    canvas.addEventListener("pointerleave", this.onPointerLeave, { signal });
    canvas.addEventListener("wheel", this.onWheel, { signal, passive: false });
    canvas.addEventListener("keydown", this.onKeyDown, { signal });
    canvas.addEventListener("contextrestored", () => this.requestFrame(), { signal });
  }

  destroy() {
    if (this.flight) this.memory.camera = this.flight.to;
    this.listeners.abort();
    this.resize.disconnect();
    cancelAnimationFrame(this.frame);
  }

  private get camera(): GlobeCamera {
    return (this.memory.camera ??= { longitude: 0, latitude: 0, zoom: 1 });
  }

  setGeometry(geometry: GlobeGeometry) {
    this.projection = new GlobeProjection(geometry);
    this.listen();
    this.measure();
  }

  setScene(scene: GlobeScene, handlers: GlobeHandlers, inPage: boolean) {
    const marks = (s: GlobeScene) => JSON.stringify([s.flagId ?? null, s.routes ?? []]);
    if (marks(scene) !== marks(this.scene) && (scene.flagId || scene.routes?.length)) {
      this.revealStart = null;
      this.reveal = prefersReducedMotion() ? 1 : 0;
    }
    this.scene = scene;
    this.handlers = handlers;
    this.inPage = inPage;
    if (!handlers.onSelect) this.hoveredId = null;
    this.requestFrame();
  }

  flyTo(target: GlobeTarget) {
    this.memory.target = target;
    this.showTarget();
  }

  /** Acerca o aleja desde los botones, sin mover el centro. */
  zoomBy(factor: number) {
    if (!this.projection) return;
    const { longitude, latitude, zoom } = this.camera;
    this.memory.target = null;
    this.travel({ longitude, latitude, zoom: zoom * factor }, 300);
  }

  private showTarget() {
    const { projection, layout, memory } = this;
    const { target } = memory;
    if (!projection || !layout || !target) return;
    const frame = "frame" in target ? target.frame : this.frameOf(projection, target.countryIds);
    if (!frame) return;
    const { longitude, latitude, radius } = frame;
    // La primera vez aparece entero, mirando hacia allá, y después aterriza.
    const isLanding = memory.camera === null;
    memory.camera ??= { longitude, latitude, zoom: 1 };
    const zoom = this.zoomFor(layout, radius);
    this.travel({ longitude, latitude, zoom }, FLIGHT_MS, isLanding ? LANDING_DELAY_MS : 0);
  }

  /** La zona que muestra a todos estos países. */
  private frameOf(projection: GlobeProjection, countryIds: string[]): GlobeFrame | null {
    const countries = this.scene.countries.filter((c) => countryIds.includes(c.isoAlpha3));
    if (countries.length === 0) return null;
    const centers = countries.map((c) => centerOf(projection.geometry, c));
    const sum = centers
      .map(toVector)
      .reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]] as Vector);
    const center = toPoint(normalize(sum));
    const reach = countries.map((c, i) => angleBetween(center, centers[i]) + sizeOf(projection.geometry, c) / 2);
    // Un país solo se muestra con sus vecinos; varios, con un poco de aire.
    const radius = Math.max(...reach) * (countries.length === 1 ? 2.2 : 1) + 4;
    return { ...center, radius: Math.max(MIN_COUNTRY_RADIUS, radius) };
  }

  /** Cuánto acercarse para que una zona de estos grados ocupe el espacio libre. */
  private zoomFor({ radius, clearance, fill }: Layout, degrees: number): number {
    const size = clearance / Math.sin((Math.min(degrees, 90) * Math.PI) / 180);
    // O se ve entero o llena el espacio: a medio camino, lo que lo rodea le cortaría los bordes.
    return size < fill * 0.9 ? 1 : Math.max(size, fill) / radius;
  }

  private travel(to: GlobeCamera, duration: number, delay = 0) {
    const { camera, layout } = this;
    if (!layout) return;
    this.stop();
    const goal: GlobeCamera = {
      longitude: to.longitude,
      latitude: clamp(to.latitude, -MAX_LATITUDE, MAX_LATITUDE),
      zoom: clamp(to.zoom, 1, MAX_ZOOM),
    };
    if (prefersReducedMotion()) {
      Object.assign(camera, goal);
    } else {
      // Si el viaje es largo se aleja un poco, para que se vea de dónde viene.
      const wide = this.zoomFor(layout, angleBetween(camera, goal) / 2 + 8);
      this.flight = {
        start: performance.now() + delay,
        duration,
        from: { ...camera },
        to: goal,
        turn: wrapLongitude(goal.longitude - camera.longitude),
        dip: clamp(wide / Math.min(camera.zoom, goal.zoom), 1 / Math.min(camera.zoom, goal.zoom), 1),
      };
    }
    this.requestFrame();
  }

  private stop() {
    this.flight = null;
    this.spin = null;
  }

  private measure() {
    const { canvas, window: free, spot } = this.elements;
    const canvasBox = canvas.getBoundingClientRect();
    const freeBox = free.getBoundingClientRect();
    const spotBox = spot.getBoundingClientRect();
    if (canvasBox.width === 0 || spotBox.width === 0) return;
    const x = spotBox.left - canvasBox.left + spotBox.width / 2;
    const y = spotBox.top - canvasBox.top + spotBox.height / 2;
    const left = Math.max(freeBox.left - canvasBox.left - CORNER_PX, 0);
    const top = Math.max(freeBox.top - canvasBox.top - CORNER_PX, 0);
    const right = Math.min(freeBox.right - canvasBox.left + CORNER_PX, canvasBox.width);
    const bottom = Math.min(freeBox.bottom - canvasBox.top + CORNER_PX, canvasBox.height);
    const next: Layout = {
      width: canvasBox.width,
      height: canvasBox.height,
      x,
      y,
      radius: spotBox.width / 2,
      clearance: Math.min(freeBox.width, freeBox.height) / 2,
      fill: Math.hypot(Math.max(x - left, right - x), Math.max(y - top, bottom - y)),
    };
    const last = this.currentLayout(performance.now());
    const sameCanvas = last?.width === next.width && last?.height === next.height;
    // Si cambió el panel y no la ventana, el globo se acomoda sin saltar.
    this.layoutChange =
      last && sameCanvas && !prefersReducedMotion() ? { start: performance.now(), from: last } : null;
    this.layout = next;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(next.width * ratio);
    const height = Math.round(next.height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      // Cambiar el tamaño borra el lienzo: se dibuja ya, para que no parpadee.
      this.paint(performance.now());
    }
    this.showTarget();
    this.requestFrame();
  }

  private currentLayout(now: number): Layout | null {
    const { layout, layoutChange: change } = this;
    if (!layout || !change) return layout;
    const t = easeOut((now - change.start) / LAYOUT_MS);
    const mix = (key: "x" | "y" | "radius") => change.from[key] + (layout[key] - change.from[key]) * t;
    return { ...layout, x: mix("x"), y: mix("y"), radius: mix("radius") };
  }

  private viewAt(now: number): GlobeView | null {
    const layout = this.currentLayout(now);
    if (!layout) return null;
    const { longitude, latitude, zoom } = this.camera;
    const { width, height, x, y, radius } = layout;
    return { longitude, latitude, x, y, radius: radius * zoom, width, height };
  }

  private requestFrame() {
    if (!this.frame) this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = () => {
    this.frame = 0;
    const now = performance.now();
    if (this.flight) this.advanceFlight(this.flight, now);
    if (this.spin) this.advanceSpin(this.spin, now);
    if (this.layoutChange && now - this.layoutChange.start >= LAYOUT_MS) this.layoutChange = null;
    if (this.reveal < 1) {
      this.revealStart ??= now + (this.flight ? FLIGHT_MS / 2 : 0);
      this.reveal = clamp((now - this.revealStart) / REVEAL_MS, 0, 1);
    }
    this.paint(now);
    this.reportZoomLimits();
    if (this.flight || this.spin || this.layoutChange || this.reveal < 1) this.requestFrame();
  };

  private paint(now: number) {
    const view = this.viewAt(now);
    if (!view || !this.projection) return;
    const ratio = this.elements.canvas.width / view.width;
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    paintGlobe(this.context, this.projection, view, this.scene, {
      hoveredId: this.hoveredId,
      reveal: easeOut(this.reveal),
      moving: this.isMoving(),
    });
  }

  private isMoving(): boolean {
    return this.flight !== null || this.spin !== null || this.pointers.size > 0;
  }

  private advanceFlight(flight: Flight, now: number) {
    const progress = clamp((now - flight.start) / flight.duration, 0, 1);
    const t = easeOut(progress);
    const { from, to } = flight;
    this.camera.longitude = wrapLongitude(from.longitude + flight.turn * t);
    this.camera.latitude = from.latitude + (to.latitude - from.latitude) * t;
    this.camera.zoom = Math.max(
      1,
      from.zoom * (to.zoom / from.zoom) ** t * flight.dip ** Math.sin(Math.PI * t),
    );
    if (progress === 1) this.flight = null;
  }

  /** El globo sigue girando al soltarlo, cada vez más lento. */
  private advanceSpin(spin: NonNullable<GlobeEngine["spin"]>, now: number) {
    const elapsed = Math.min(now - spin.last, 50);
    const slowdown = FRICTION ** elapsed;
    this.rotate(spin.longitude * elapsed, spin.latitude * elapsed);
    spin.longitude *= slowdown;
    spin.latitude *= slowdown;
    spin.last = now;
    if (Math.hypot(spin.longitude, spin.latitude) * this.camera.zoom < 0.004) this.spin = null;
  }

  /** Gira el globo a mano. */
  private rotate(longitude: number, latitude: number) {
    this.memory.target = null;
    this.camera.longitude = wrapLongitude(this.camera.longitude + longitude);
    this.camera.latitude = clamp(this.camera.latitude + latitude, -MAX_LATITUDE, MAX_LATITUDE);
    this.reportTurn();
  }

  /** Gira el globo como si se arrastrara estos píxeles. */
  private dragBy(dx: number, dy: number): { longitude: number; latitude: number } {
    const degrees = 180 / Math.PI / ((this.layout?.radius ?? 1) * this.camera.zoom);
    // Lejos del ecuador los meridianos están más juntos.
    const narrowing = Math.max(0.3, Math.cos((this.camera.latitude * Math.PI) / 180));
    const turn = { longitude: (-dx * degrees) / narrowing, latitude: dy * degrees };
    this.rotate(turn.longitude, turn.latitude);
    return turn;
  }

  /** Acerca o aleja sin mover lo que está bajo los dedos o el cursor. */
  private zoomAt(x: number, y: number, factor: number) {
    if (!this.layout) return;
    const before = this.camera.zoom;
    this.camera.zoom = clamp(before * factor, 1, MAX_ZOOM);
    const growth = this.camera.zoom / before;
    this.dragBy((x - this.layout.x) * (1 - growth), (y - this.layout.y) * (1 - growth));
  }

  private reportTurn() {
    const { projection, scene, handlers, camera } = this;
    if (!projection || !handlers.onTurn) return;
    let nearest = 180;
    let facing: string | null = null;
    for (const country of scene.countries) {
      const distance = angleBetween(camera, centerOf(projection.geometry, country));
      if (distance >= nearest) continue;
      nearest = distance;
      facing = country.isoAlpha3;
    }
    if (facing) handlers.onTurn(facing);
  }

  private reportZoomLimits() {
    const zoom = this.flight?.to.zoom ?? this.camera.zoom;
    const limits = { canZoomIn: zoom < MAX_ZOOM - 0.01, canZoomOut: zoom > 1.01 };
    if (limits.canZoomIn === this.limits.canZoomIn && limits.canZoomOut === this.limits.canZoomOut) return;
    this.limits = limits;
    this.onZoomLimits(limits);
  }

  private findCountry(x: number, y: number): string | null {
    const view = this.viewAt(performance.now());
    if (!view || !this.projection) return null;
    this.projection.look(view);
    return countryAt(this.projection, view, this.scene.countries, x, y);
  }

  private hover(id: string | null) {
    this.elements.canvas.style.cursor = id ? "pointer" : "";
    if (id === this.hoveredId) return;
    this.hoveredId = id;
    this.requestFrame();
  }

  private readonly onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    const { canvas } = this.elements;
    const { x, y } = positionIn(canvas, event);
    this.stop();
    canvas.setPointerCapture(event.pointerId);
    this.pointers.set(event.pointerId, { x, y });
    const isSecond = this.pointers.size > 1;
    this.drag = { startX: x, startY: y, moved: isSecond, time: event.timeStamp, longitude: 0, latitude: 0 };
  };

  private readonly onPointerMove = (event: PointerEvent) => {
    const { canvas } = this.elements;
    const { x, y } = positionIn(canvas, event);
    const pointer = this.pointers.get(event.pointerId);
    if (!pointer) {
      if (event.pointerType === "mouse" && this.handlers.onSelect) this.hover(this.findCountry(x, y));
      return;
    }
    if (this.pointers.size === 1) {
      this.moveOne(pointer, x, y, event);
    } else {
      const [a, b] = this.pointers.values();
      const before = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) };
      Object.assign(pointer, { x, y });
      const after = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) };
      this.zoomAt(after.x, after.y, after.gap / Math.max(before.gap, 1));
      this.dragBy(after.x - before.x, after.y - before.y);
    }
    this.requestFrame();
  };

  private moveOne(pointer: { x: number; y: number }, x: number, y: number, event: PointerEvent) {
    const { drag } = this;
    if (!drag.moved) {
      const tolerance = event.pointerType === "mouse" ? TAP_TOLERANCE_PX.mouse : TAP_TOLERANCE_PX.touch;
      if (Math.hypot(x - drag.startX, y - drag.startY) < tolerance) return;
      drag.moved = true;
      this.hover(null);
      this.elements.canvas.style.cursor = "grabbing";
    } else {
      const turn = this.dragBy(x - pointer.x, y - pointer.y);
      const elapsed = Math.max(event.timeStamp - drag.time, 1);
      drag.longitude = drag.longitude * 0.4 + (turn.longitude / elapsed) * 0.6;
      drag.latitude = drag.latitude * 0.4 + (turn.latitude / elapsed) * 0.6;
    }
    drag.time = event.timeStamp;
    Object.assign(pointer, { x, y });
  }

  private readonly onPointerUp = (event: PointerEvent) => {
    if (!this.pointers.delete(event.pointerId)) return;
    this.requestFrame();
    const { drag, handlers } = this;
    this.elements.canvas.style.cursor = "";
    if (!drag.moved) {
      const id = handlers.onSelect ? this.findCountry(drag.startX, drag.startY) : null;
      if (id) handlers.onSelect?.(id);
      return;
    }
    const stillMoving = event.timeStamp - drag.time < 60;
    if (this.pointers.size > 0 || !stillMoving || prefersReducedMotion()) return;
    const speed = Math.hypot(drag.longitude, drag.latitude) * this.camera.zoom;
    const brake = Math.min(1, MAX_SPIN / speed);
    this.spin = {
      longitude: drag.longitude * brake,
      latitude: drag.latitude * brake,
      last: performance.now(),
    };
  };

  private readonly onPointerCancel = (event: PointerEvent) => {
    this.pointers.delete(event.pointerId);
    this.requestFrame();
    this.elements.canvas.style.cursor = "";
  };

  private readonly onPointerLeave = () => {
    if (this.pointers.size === 0) this.hover(null);
  };

  private readonly onWheel = (event: WheelEvent) => {
    // Al juntar los dedos en un panel táctil, el navegador avisa con ctrlKey.
    if (this.inPage && !event.ctrlKey) return;
    event.preventDefault();
    this.stop();
    const { x, y } = positionIn(this.elements.canvas, event);
    const pixels = event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1);
    this.zoomAt(x, y, Math.exp(-pixels * (event.ctrlKey ? 0.01 : 0.0018)));
    this.requestFrame();
  };

  private readonly onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const step = 12 / this.camera.zoom;
    const { layout, handlers } = this;
    if (event.key === "ArrowLeft") this.nudge(-step, 0);
    else if (event.key === "ArrowRight") this.nudge(step, 0);
    else if (event.key === "ArrowUp") this.nudge(0, step);
    else if (event.key === "ArrowDown") this.nudge(0, -step);
    else if (event.key === "+" || event.key === "=") this.zoomBy(1.5);
    else if (event.key === "-") this.zoomBy(1 / 1.5);
    else if ((event.key === "Enter" || event.key === " ") && handlers.onSelect && layout) {
      const id = this.findCountry(layout.x, layout.y);
      if (id) handlers.onSelect(id);
    } else return;
    event.preventDefault();
  };

  private nudge(longitude: number, latitude: number) {
    this.stop();
    this.rotate(longitude, latitude);
    this.requestFrame();
  }
}

function positionIn(element: HTMLElement, event: MouseEvent) {
  const box = element.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const easeOut = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
