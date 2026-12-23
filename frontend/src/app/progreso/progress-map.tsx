"use client";

import { useMemo, useState } from "react";
import { HelpTip } from "@/components/help-tip";
import { type CountryState, InteractiveMap } from "@/components/map/interactive-map";
import { MasteryLevel } from "@/components/mastery-level";
import type { GameMap } from "@/lib/map";
import {
  type CountryProgress,
  type MasteryTopic,
  isMastered,
  masteryPercent,
  MAX_LEVEL,
} from "@/lib/mastery";
import styles from "./progreso.module.css";

interface ProgressCountry {
  isoAlpha3: string;
  name: string;
  flagCode: string;
  capital: string;
  continent: { code: string; name: string };
}

interface ProgressMapProps {
  /** De qué es el dominio: de las capitales o de las banderas. */
  topic: MasteryTopic;
  map: GameMap;
  /** Todos los países, en el orden de juego de los continentes. */
  countries: ProgressCountry[];
  /** Solo los países que el jugador ya respondió. */
  progress: CountryProgress[];
}

const LEVELS = Array.from({ length: MAX_LEVEL + 1 }, (_, level) => level);

/** Con el mundo entero a la vista, los círculos del juego taparían continentes completos. */
const MARKER = { belowPx: 4, radiusPx: 3 };

export function ProgressMap({ topic, map, countries, progress }: ProgressMapProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const byCountry = useMemo(() => new Map(progress.map((p) => [p.isoAlpha3, p])), [progress]);
  const states = useMemo(
    () =>
      Object.fromEntries(
        countries.map(({ isoAlpha3 }): [string, CountryState] => {
          const state = byCountry.get(isoAlpha3);
          return [isoAlpha3, state ? `level-${state.level}` : "unseen"];
        }),
      ),
    [countries, byCountry],
  );
  const dueIds = useMemo(
    () => new Set(progress.filter((p) => p.isDue).map((p) => p.isoAlpha3)),
    [progress],
  );
  const continents = useMemo(() => summarizeContinents(countries, byCountry), [countries, byCountry]);

  const selected = countries.find((c) => c.isoAlpha3 === selectedId);
  const mastered = progress.filter(isMastered).length;

  return (
    <>
      <p className={styles.summary}>
        Dominio del mundo en {topic === "flag" ? "banderas" : "capitales"}:{" "}
        <strong>{formatPercent(masteryPercent(progress, countries.length))}</strong>
        <HelpTip label="¿Cómo se calcula el dominio?">
          Acertar una {topic === "flag" ? "bandera" : "capital"} a la primera suma 20% a su país y fallarla resta 40%. Con 100% lo
          dominas. El dominio del mundo es el promedio de todos los países.
        </HelpTip>
      </p>
      <p className={styles.summaryDetail}>
        {progress.length === 0
          ? "Juega una lección y tu mapa empezará a colorearse."
          : `Dominas ${mastered} de ${countries.length} países y ya viste ${progress.length}. ${
              dueIds.size === 0 ? "No tienes repasos pendientes." : `Te toca repasar ${dueIds.size}.`
            }`}
      </p>

      <div className={styles.map}>
        <InteractiveMap
          map={map}
          label="Mapa del mundo coloreado según tu progreso"
          states={states}
          dueIds={dueIds}
          outlinedId={selectedId}
          onSelect={setSelectedId}
          marker={MARKER}
        />
      </div>

      <ul className={styles.legend} aria-label="Colores del mapa">
        <li>
          <span className={`${styles.swatch} ${styles.unseen}`} aria-hidden />
          Sin ver
        </li>
        <li>
          Dominio 0%
          <span className={styles.scale} aria-hidden>
            {LEVELS.map((level) => (
              <span key={level} style={{ background: `var(--map-level-${level})` }} />
            ))}
          </span>
          100%
        </li>
        <li>
          <span className={`${styles.swatch} ${styles.due}`} aria-hidden />
          Toca repasar
        </li>
      </ul>

      <section className={styles.country} aria-live="polite">
        {selected ? (
          <CountryCard country={selected} progress={byCountry.get(selected.isoAlpha3)} />
        ) : (
          <p className={styles.hint}>Toca un país para ver su bandera, su capital y tu nivel.</p>
        )}
      </section>

      <section>
        <h2 className={styles.continentsTitle}>Por continente</h2>
        <ul className={styles.continents}>
          {continents.map((c) => (
            <li key={c.code}>
              <span className={styles.continentName}>{c.name}</span>
              <span className={styles.continentPercent}>{formatPercent(c.percent)}</span>
              <span className={styles.bar} aria-hidden>
                <span style={{ width: `${c.percent}%` }} />
              </span>
              <span className={styles.continentSeen}>
                {c.seen === 0
                  ? `Todavía no juegas aquí. Son ${c.total} países.`
                  : `Dominas ${c.mastered} de ${c.total} y ya viste ${c.seen}`}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function CountryCard({
  country,
  progress,
}: {
  country: ProgressCountry;
  progress: CountryProgress | undefined;
}) {
  return (
    <>
      <span className={`fi fi-${country.flagCode} ${styles.flag}`} aria-hidden />
      <div className={styles.countryText}>
        <strong>{country.name}</strong>
        <span>Capital: {country.capital}</span>
        {progress && (
          <>
            <span>Dominio {formatPercent(masteryPercent([progress], 1))}</span>
            <span>
              Acertaste {progress.correctCount} de {progress.answerCount}{" "}
              {progress.answerCount === 1 ? "vez" : "veces"}
            </span>
          </>
        )}
        {progress?.isDue && <span className={styles.dueNote}>Te toca repasarla</span>}
      </div>
      {progress ? (
        <MasteryLevel level={progress.level} />
      ) : (
        <span className={styles.unseenNote}>Todavía no te ha salido</span>
      )}
    </>
  );
}

interface ContinentSummary {
  code: string;
  name: string;
  total: number;
  seen: number;
  mastered: number;
  /** Dominio promedio, de 0 a 100. */
  percent: number;
}

function summarizeContinents(
  countries: ProgressCountry[],
  progress: ReadonlyMap<string, CountryProgress>,
): ContinentSummary[] {
  const groups = new Map<string, { name: string; ids: string[] }>();
  for (const { isoAlpha3, continent } of countries) {
    const group = groups.get(continent.code) ?? { name: continent.name, ids: [] };
    group.ids.push(isoAlpha3);
    groups.set(continent.code, group);
  }
  return [...groups].map(([code, { name, ids }]) => {
    const seen = ids.flatMap((id) => progress.get(id) ?? []);
    return {
      code,
      name,
      total: ids.length,
      seen: seen.length,
      mastered: seen.filter(isMastered).length,
      percent: masteryPercent(seen, ids.length),
    };
  });
}

/** Hacia abajo, para que 100% sea solo con todo dominado; un avance chico no se muestra como 0%. */
function formatPercent(percent: number): string {
  if (percent > 0 && percent < 1) return "<1%";
  // El margen evita que un error de coma flotante baje un punto (59,999… en vez de 60).
  return `${Math.floor(percent + 1e-9)}%`;
}
