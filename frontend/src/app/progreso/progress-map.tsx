"use client";

import { useMemo, useState } from "react";
import { HelpTip } from "@/components/help-tip";
import { InteractiveMap } from "@/components/map/interactive-map";
import { MasteryLevel } from "@/components/mastery-level";
import type { GameMap } from "@/lib/map";
import {
  type CountryProgress,
  isMastered,
  MAX_LEVEL,
  type ProgressStatus,
  progressStatus,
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
  map: GameMap;
  /** Todos los países, en el orden de juego de los continentes. */
  countries: ProgressCountry[];
  /** Solo los países que el jugador ya respondió. */
  progress: CountryProgress[];
}

const LEGEND: { status: ProgressStatus; label: string }[] = [
  { status: "unseen", label: "Sin ver" },
  { status: "learning", label: "Aprendiendo" },
  { status: "mastered", label: "Dominado" },
  { status: "due", label: "Toca repasar" },
];

/** Con el mundo entero a la vista, los círculos del juego taparían continentes completos. */
const MARKER = { belowPx: 4, radiusPx: 3 };

export function ProgressMap({ map, countries, progress }: ProgressMapProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const byCountry = useMemo(() => new Map(progress.map((p) => [p.isoAlpha3, p])), [progress]);
  const states = useMemo(
    () =>
      Object.fromEntries(
        countries.map((c) => [c.isoAlpha3, progressStatus(byCountry.get(c.isoAlpha3))]),
      ),
    [countries, byCountry],
  );
  const continents = useMemo(() => summarizeContinents(countries, byCountry), [countries, byCountry]);

  const selected = countries.find((c) => c.isoAlpha3 === selectedId);
  const mastered = progress.filter(isMastered).length;
  const due = progress.filter((p) => p.isDue).length;

  return (
    <>
      <p className={styles.summary}>
        Dominas <strong>{mastered}</strong> de {countries.length} países
        <HelpTip label="¿Cuándo domino un país?">
          Dominas un país cuando su capital llega a {MAX_LEVEL} puntos. Ganas uno cada vez que
          aciertas a la primera, en Trivia o en Mapa.
        </HelpTip>
      </p>
      <p className={styles.summaryDetail}>
        {progress.length === 0
          ? "Juega una lección y tu mapa empezará a colorearse."
          : `Ya viste ${progress.length}. ${due === 0 ? "No tienes repasos pendientes." : `Te toca repasar ${due}.`}`}
      </p>

      <div className={styles.map}>
        <InteractiveMap
          map={map}
          label="Mapa del mundo coloreado según tu progreso"
          states={states}
          outlinedId={selectedId}
          onSelect={setSelectedId}
          marker={MARKER}
        />
      </div>

      <ul className={styles.legend} aria-label="Colores del mapa">
        {LEGEND.map(({ status, label }) => (
          <li key={status}>
            <span className={`${styles.swatch} ${styles[status]}`} aria-hidden />
            {label}
          </li>
        ))}
      </ul>

      <section className={styles.country} aria-live="polite">
        {selected ? (
          <CountryCard country={selected} progress={byCountry.get(selected.isoAlpha3)} />
        ) : (
          <p className={styles.hint}>Toca un país para ver su capital y tu nivel.</p>
        )}
      </section>

      <section>
        <h2 className={styles.continentsTitle}>Por continente</h2>
        <ul className={styles.continents}>
          {continents.map((c) => (
            <li key={c.code}>
              <span className={styles.continentName}>{c.name}</span>
              <span className={styles.continentCount}>
                Dominas {c.mastered} de {c.total}
              </span>
              <span className={styles.bar} aria-hidden>
                <span className={styles.mastered} style={{ width: percent(c.mastered, c.total) }} />
                <span
                  className={styles.learning}
                  style={{ width: percent(c.seen - c.mastered, c.total) }}
                />
              </span>
              <span className={styles.continentSeen}>
                {c.seen === 0 ? "Todavía no juegas aquí" : `Ya viste ${c.seen}`}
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
}

function summarizeContinents(
  countries: ProgressCountry[],
  progress: ReadonlyMap<string, CountryProgress>,
): ContinentSummary[] {
  const summaries = new Map<string, ContinentSummary>();
  for (const { isoAlpha3, continent } of countries) {
    const summary = summaries.get(continent.code) ?? { ...continent, total: 0, seen: 0, mastered: 0 };
    const state = progress.get(isoAlpha3);
    summary.total += 1;
    if (state) summary.seen += 1;
    if (isMastered(state)) summary.mastered += 1;
    summaries.set(continent.code, summary);
  }
  return [...summaries.values()];
}

const percent = (part: number, total: number) => `${(part / total) * 100}%`;
