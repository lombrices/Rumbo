"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { MODES } from "@/app/game-modes";
import buttons from "@/components/button.module.css";
import { FitText } from "@/components/fit-text";
import { Globe } from "@/components/globe/globe";
import { Gores } from "@/components/globe/gores";
import type { GlobeTone } from "@/components/globe/palette";
import { HelpTip } from "@/components/help-tip";
import { ProgressLegend } from "@/components/progress-legend";
import type { AtlasCountry } from "@/lib/atlas";
import type { Continent } from "@/lib/countries";
import { CONTINENT_FRAMES } from "@/lib/globe/frames";
import {
  type CountryProgress,
  type MasteryTopic,
  MAX_LEVEL,
  PROGRESS_HREF,
  progressTone,
} from "@/lib/mastery";
import { useMediaQuery } from "@/lib/use-media-query";
import { CountryCard } from "./country-card";
import { CountrySearch } from "./country-search";
import styles from "./progreso.module.css";

const TOPICS: { id: MasteryTopic; name: string; things: string }[] = [
  { id: "capital", name: "Capitales", things: "capitales" },
  { id: "flag", name: "Banderas", things: "banderas" },
];

/** Desde este ancho, progreso.module.css cambia el globo por el mundo desplegado. */
const WIDE_SCREEN = "(min-width: 1024px)";

interface WorldProps {
  countries: AtlasCountry[];
  continents: Continent[];
  /** Avance del jugador en cada tema, o `null` si juega sin cuenta. */
  progress: Record<MasteryTopic, CountryProgress[]> | null;
}

export function World({ countries, continents, progress }: WorldProps) {
  const params = useSearchParams();
  const topic = TOPICS[params.get("ver") === "banderas" ? 1 : 0];
  const isWide = useMediaQuery(WIDE_SCREEN);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [zoneCode, setZoneCode] = useState<string | null>(null);

  const answers = useMemo(() => byCountry(progress?.[topic.id] ?? []), [progress, topic.id]);
  const paint = useMemo(
    () => paintWorld(countries, progress && answers, zoneCode),
    [countries, progress, answers, zoneCode],
  );

  const shown = countries.find((c) => c.isoAlpha3 === (hoveredId ?? chosenId));
  const zone = continents.find((c) => c.code === zoneCode);
  const place = continents.find((c) => c.code === (shown?.continentCode ?? zoneCode));
  const mode = MODES.find((m) => m.topic === topic.id)!;

  return (
    <>
      <CountrySearch countries={countries} onFind={setChosenId} />
      {progress && (
        <div className={styles.legend}>
          <ProgressLegend showDue />
        </div>
      )}

      <div className={styles.globe}>
        <Globe
          label="Globo terráqueo con tu avance."
          countries={countries}
          {...paint}
          outlinedId={chosenId}
          target={
            chosenId
              ? { countryIds: [chosenId] }
              : { frame: zone ? CONTINENT_FRAMES[zone.code] : { ...CONTINENT_FRAMES.africa, radius: 90 } }
          }
          targetKey={chosenId ?? zoneCode ?? "mundo"}
          onSelect={(id) => setChosenId(id === chosenId ? null : id)}
          zoomButtons
        />
      </div>
      <div className={styles.gores}>
        <Gores
          label="Mapa del mundo con tu avance. Busca un país para ver su ficha."
          countries={countries}
          {...paint}
          outlinedId={shown?.isoAlpha3 ?? null}
          onHover={setHoveredId}
          onSelect={(id) => setChosenId(id === chosenId ? null : id)}
          ready={isWide}
        />
      </div>

      {progress ? (
        <>
          <fieldset className={styles.topics}>
            <legend>Qué avance ver</legend>
            {TOPICS.map(({ id, name }) => (
              <label key={id}>
                <input
                  type="radio"
                  name="tema"
                  checked={id === topic.id}
                  onChange={() => window.history.replaceState(null, "", PROGRESS_HREF[id])}
                />
                {name}
              </label>
            ))}
          </fieldset>
          <Summary
            things={topic.things}
            worldTotal={countries.length}
            zone={zone}
            countries={zone ? countries.filter((c) => c.continentCode === zone.code) : countries}
            answers={answers}
          />
          <Zones
            continents={continents}
            countries={countries}
            answers={answers}
            chosen={zoneCode}
            onChoose={(code) => {
              setChosenId(null);
              setZoneCode(code === zoneCode ? null : code);
            }}
          />
        </>
      ) : (
        <div className={styles.summary}>
          <h1>
            <FitText>Inicia sesión para ver tu mundo</FitText>
          </h1>
          <p>
            Cada país se colorea según lo que aprendes de su capital y su bandera. Para eso
            necesitamos guardar tu avance.
          </p>
        </div>
      )}

      <section className={styles.country} aria-label="País elegido" aria-live="polite">
        {shown ? (
          <CountryCard
            country={shown}
            progress={
              progress && {
                capital: progress.capital.find((p) => p.isoAlpha3 === shown.isoAlpha3),
                flag: progress.flag.find((p) => p.isoAlpha3 === shown.isoAlpha3),
              }
            }
            onClose={() => setChosenId(null)}
          />
        ) : (
          <p className={styles.hint}>Pasa por el mapa o busca un país para ver su ficha.</p>
        )}
      </section>

      {progress || place ? (
        <Link
          href={place ? `${mode.path}/${place.code}` : `/?modo=${mode.id}`}
          className={`${buttons.primary} ${styles.play}`}
        >
          Jugar{place && <span> en {place.name}</span>}
        </Link>
      ) : (
        <Link href="/entrar" className={`${buttons.primary} ${styles.play}`}>
          Entrar
        </Link>
      )}
    </>
  );
}

type Answers = ReadonlyMap<string, CountryProgress>;

const byCountry = (progress: CountryProgress[]): Answers =>
  new Map(progress.map((p) => [p.isoAlpha3, p]));

/** Los colores del mapa. Con un continente elegido, los demás quedan apagados. */
function paintWorld(countries: AtlasCountry[], answers: Answers | null, zoneCode: string | null) {
  const tones: Record<string, GlobeTone> = {};
  const dueIds = new Set<string>();
  for (const { isoAlpha3, continentCode } of countries) {
    const answer = answers?.get(isoAlpha3);
    if (zoneCode && continentCode !== zoneCode) {
      tones[isoAlpha3] = "outside";
    } else if (answer) {
      tones[isoAlpha3] = progressTone(answer);
      if (answer.isDue) dueIds.add(isoAlpha3);
    }
  }
  const base: GlobeTone = answers ? "unknown" : "known";
  return { tones, dueIds, countryTone: base, landTone: zoneCode ? ("outside" as const) : base };
}

/** Cuántos países conoce y domina, y cuántos le toca repasar. */
function count(countries: AtlasCountry[], answers: Answers) {
  const answered = countries.flatMap((c) => answers.get(c.isoAlpha3) ?? []);
  return {
    known: answered.filter((p) => p.level > 0).length,
    mastered: answered.filter((p) => p.level === MAX_LEVEL).length,
    due: answered.filter((p) => p.isDue).length,
    answered: answered.length,
    total: countries.length,
  };
}

interface SummaryProps {
  things: string;
  worldTotal: number;
  /** Continente elegido: el resumen es solo de él. */
  zone: Continent | undefined;
  countries: AtlasCountry[];
  answers: Answers;
}

function Summary({ things, worldTotal, zone, countries, answers }: SummaryProps) {
  const { known, mastered, due, answered, total } = count(countries, answers);
  // Todos los títulos van del tamaño del más largo, para que el mapa no se mueva entre uno y otro.
  const longest = TOPICS.map((t) => `${worldTotal} de ${worldTotal} ${t.things}`);
  return (
    <div className={styles.summary}>
      <h1>
        <FitText like={longest}>{`${known} de ${total} ${things}`}</FitText>
      </h1>
      <p>
        {answered === 0
          ? zone
            ? `Todavía no juegas en ${zone.name}.`
            : "Juega una lección y tu mundo empezará a colorearse."
          : `${zone ? `En ${zone.name} dominas` : "Dominas"} ${mastered}. ${
              due === 0 ? "No tienes repasos pendientes." : `Te toca repasar ${due}.`
            }`}{" "}
        <HelpTip label="¿Qué significan los colores?">
          Cada país tiene {MAX_LEVEL} puntos. Acertar a la primera suma uno y fallar resta dos. Con
          un punto ya lo conoces y se pinta de blanco; con los {MAX_LEVEL} lo dominas y queda
          amarillo.
        </HelpTip>
      </p>
    </div>
  );
}

interface ZonesProps {
  continents: Continent[];
  countries: AtlasCountry[];
  answers: Answers;
  chosen: string | null;
  onChoose: (continentCode: string) => void;
}

/** Una barra por continente: al tocarla, el mapa y el resumen muestran solo ese. */
function Zones({ continents, countries, answers, chosen, onChoose }: ZonesProps) {
  return (
    <ul className={styles.zones} aria-label="Tu avance por continente">
      {continents.map(({ code, name }) => {
        const inZone = countries.filter((c) => c.continentCode === code);
        const { known, mastered, total } = count(inZone, answers);
        return (
          <li key={code}>
            <button
              type="button"
              aria-pressed={code === chosen}
              aria-label={`${name}: conoces ${known} de ${total}`}
              onClick={() => onChoose(code)}
            >
              {name}
              <span className={styles.bar}>
                <span className={styles.barMastered} style={{ width: `${(100 * mastered) / total}%` }} />
                <span
                  className={styles.barKnown}
                  style={{ width: `${(100 * (known - mastered)) / total}%` }}
                />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
