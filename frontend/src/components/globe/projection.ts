import { type GeoPoint, toPoint, toVector, type Vector } from "@/lib/globe/geo";
import type { GeometryRing, GlobeGeometry } from "./geometry";

/** Cómo se ve el globo en un momento: adónde mira y qué lugar ocupa en el lienzo, en píxeles CSS. */
export interface GlobeView extends GeoPoint {
  x: number;
  y: number;
  radius: number;
  width: number;
  height: number;
}

/**
 * El globo visto desde muy lejos (proyección ortográfica). Lo que queda detrás
 * del horizonte se pega al borde, para que los países que lo cruzan se cierren
 * bien.
 */
export class GlobeProjection {
  // Dónde cae cada punto en el lienzo, y si está del lado que se ve. Se calcula
  // una vez por cuadro y solo para las líneas que hacen falta.
  private readonly x: Float32Array;
  private readonly y: Float32Array;
  private readonly front: Uint8Array;
  private readonly lineFrame: Uint32Array;
  private readonly lineFront: Uint8Array;
  private frame = 0;
  /** Los puntos más juntos que esto, en píxeles, se dibujan como uno solo. */
  private minStep = 1;

  private view: GlobeView = { longitude: 0, latitude: 0, x: 0, y: 0, radius: 1, width: 0, height: 0 };
  // Ejes de la vista: hacia la derecha de la pantalla, hacia arriba y hacia quien mira.
  private right: Vector = [0, 1, 0];
  private up: Vector = [0, 0, 1];
  private toward: Vector = [1, 0, 0];

  constructor(readonly geometry: GlobeGeometry) {
    const points = geometry.points.length / 3;
    const lines = geometry.starts.length - 1;
    this.x = new Float32Array(points);
    this.y = new Float32Array(points);
    this.front = new Uint8Array(points);
    this.lineFrame = new Uint32Array(lines);
    this.lineFront = new Uint8Array(lines);
  }

  /** Apunta el globo. Con `moving` traza menos puntos: en movimiento no se nota y va más fluido. */
  look(view: GlobeView, moving = false) {
    const longitude = (view.longitude * Math.PI) / 180;
    const latitude = (view.latitude * Math.PI) / 180;
    this.view = view;
    this.minStep = moving ? 2.5 : 0.7;
    this.frame += 1;
    this.right = [-Math.sin(longitude), Math.cos(longitude), 0];
    this.up = [
      -Math.sin(latitude) * Math.cos(longitude),
      -Math.sin(latitude) * Math.sin(longitude),
      Math.cos(latitude),
    ];
    this.toward = toVector(view);
  }

  /** Dónde cae un punto en el lienzo. Con `depth` negativo está al otro lado del globo. */
  project(point: Vector): { x: number; y: number; depth: number } {
    const { view } = this;
    return {
      x: view.x + dot(point, this.right) * view.radius,
      y: view.y - dot(point, this.up) * view.radius,
      depth: dot(point, this.toward),
    };
  }

  /** Punto de la Tierra que está bajo un punto del lienzo, o `null` si cae fuera del globo. */
  pointAt(x: number, y: number): GeoPoint | null {
    const { view, right, up, toward } = this;
    const a = (x - view.x) / view.radius;
    const b = (view.y - y) / view.radius;
    if (Math.hypot(a, b) > 1) return null;
    const c = Math.sqrt(1 - a * a - b * b);
    return toPoint([0, 1, 2].map((i) => a * right[i] + b * up[i] + c * toward[i]) as Vector);
  }

  isVisible(ring: GeometryRing): boolean {
    const { view } = this;
    const { x, y, depth } = this.project([ring.x, ring.y, ring.z]);
    const reach = ring.reach * view.radius;
    if (depth < -ring.reach) return false;
    if (x + reach < 0 || x - reach > view.width || y + reach < 0 || y - reach > view.height) return false;
    return ring.lines.some((line) => this.projectLine(indexOf(line)));
  }

  /** Agrega el contorno cerrado de un anillo, para rellenarlo. */
  traceRing(path: CanvasPath, ring: GeometryRing) {
    let started = false;
    let lastX = 0;
    let lastY = 0;
    this.eachPoint(ring, (x, y) => {
      if (!started) path.moveTo(x, y);
      else if (Math.abs(x - lastX) + Math.abs(y - lastY) < this.minStep) return;
      else path.lineTo(x, y);
      started = true;
      lastX = x;
      lastY = y;
    });
    path.closePath();
  }

  /** Agrega la parte de una línea que está a la vista, sin repasar el borde del globo. */
  traceLine(path: CanvasPath, line: number) {
    const index = indexOf(line);
    if (!this.projectLine(index)) return;
    const { x, y, front } = this;
    const first = this.geometry.starts[index];
    const last = this.geometry.starts[index + 1] - 1;
    let drawing = false;
    let lastX = 0;
    let lastY = 0;
    for (let i = first; i <= last; i++) {
      if (!front[i]) {
        if (drawing) path.lineTo(x[i], y[i]);
        drawing = false;
        continue;
      }
      if (!drawing) {
        const from = Math.max(first, i - 1);
        path.moveTo(x[from], y[from]);
        drawing = true;
      } else if (i < last && Math.abs(x[i] - lastX) + Math.abs(y[i] - lastY) < this.minStep) {
        continue;
      }
      path.lineTo(x[i], y[i]);
      lastX = x[i];
      lastY = y[i];
    }
  }

  /** Agrega la parte a la vista de una línea que no es de un país, como las de la cuadrícula. */
  tracePoints(path: CanvasPath, points: Vector[]) {
    let drawing = false;
    for (const point of points) {
      const { x, y, depth } = this.project(point);
      if (depth > 0 && drawing) path.lineTo(x, y);
      else if (depth > 0) path.moveTo(x, y);
      drawing = depth > 0;
    }
  }

  /** Si un punto del lienzo queda dentro de los anillos: se cuentan los bordes que hay a su derecha. */
  contains(rings: GeometryRing[], pointX: number, pointY: number): boolean {
    let inside = false;
    for (const ring of rings) {
      if (!this.isVisible(ring)) continue;
      let lastX = NaN;
      let lastY = NaN;
      this.eachPoint(ring, (x, y) => {
        const crosses = y > pointY !== lastY > pointY;
        if (crosses && pointX < ((lastX - x) * (pointY - y)) / (lastY - y) + x) inside = !inside;
        lastX = x;
        lastY = y;
      });
    }
    return inside;
  }

  private eachPoint(ring: GeometryRing, visit: (x: number, y: number) => void) {
    const { starts } = this.geometry;
    for (const line of ring.lines) {
      const index = indexOf(line);
      this.projectLine(index);
      const first = starts[index];
      const last = starts[index + 1] - 1;
      if (line < 0) for (let i = last; i >= first; i--) visit(this.x[i], this.y[i]);
      else for (let i = first; i <= last; i++) visit(this.x[i], this.y[i]);
    }
  }

  /** Calcula dónde caen los puntos de una línea. Devuelve si alguno está a la vista. */
  private projectLine(index: number): boolean {
    if (this.lineFrame[index] === this.frame) return this.lineFront[index] === 1;
    const { points, starts } = this.geometry;
    const { view, right, up, toward } = this;
    let anyFront = 0;
    for (let i = starts[index]; i < starts[index + 1]; i++) {
      const px = points[i * 3];
      const py = points[i * 3 + 1];
      const pz = points[i * 3 + 2];
      let a = right[0] * px + right[1] * py;
      let b = up[0] * px + up[1] * py + up[2] * pz;
      const isFront = toward[0] * px + toward[1] * py + toward[2] * pz >= 0;
      if (isFront) {
        anyFront = 1;
      } else {
        const length = Math.sqrt(a * a + b * b) || 1;
        a /= length;
        b /= length;
      }
      this.front[i] = isFront ? 1 : 0;
      this.x[i] = view.x + a * view.radius;
      this.y[i] = view.y - b * view.radius;
    }
    this.lineFrame[index] = this.frame;
    this.lineFront[index] = anyFront;
    return anyFront === 1;
  }
}

/** Una línea recorrida al revés se anota como `~n`. */
const indexOf = (line: number) => (line < 0 ? ~line : line);

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
