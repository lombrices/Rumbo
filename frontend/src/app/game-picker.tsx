"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import buttons from "@/components/button.module.css";
import { Globe } from "@/components/globe/globe";
import { ProgressLegend } from "@/components/progress-legend";
import type { AtlasCountry } from "@/lib/atlas";
import type { Continent } from "@/lib/countries";
import { CONTINENT_FRAMES } from "@/lib/globe/frames";
import { type CountryProgress, type MasteryTopic, progressTone } from "@/lib/mastery";
import { MODES } from "./game-modes";
import styles from "./home.module.css";

/** El globo empieza mirando a África, con Europa a la vista. */
const FIRST_CONTINENT = "africa";

interface GamePickerProps {
  countries: AtlasCountry[];
  continents: Continent[];
  /** Avance del jugador en cada tema, o `null` si juega sin cuenta. */
  progress: Record<MasteryTopic, CountryProgress[]> | null;
}

/**
 * Cómo jugar y dónde. Se juega en el continente que queda al frente al girar el
 * globo, o en el que se elige de la lista. Las dos cosas quedan en la URL, para
 * volver a lo mismo después de una lección.
 */
export function GamePicker({ countries, continents, progress }: GamePickerProps) {
  const params = useSearchParams();
  const mode = MODES.find((m) => m.id === params.get("modo")) ?? MODES[0];
  const continent =
    continents.find((c) => c.code === params.get("continente")) ??
    continents.find((c) => c.code === FIRST_CONTINENT) ??
    continents[0];
  // El globo vuela al elegir de la lista, no cuando ya se giró a mano.
  const [flight, setFlight] = useState({ to: continent.code, number: 0 });

  function choose(changes: { modo?: string; continente?: string }) {
    const query = new URLSearchParams({ modo: mode.id, continente: continent.code, ...changes });
    window.history.replaceState(null, "", `/?${query}`);
  }

  function goTo(continentCode: string) {
    choose({ continente: continentCode });
    setFlight(({ number }) => ({ to: continentCode, number: number + 1 }));
  }

  const continentOf = (isoAlpha3: string) =>
    countries.find((c) => c.isoAlpha3 === isoAlpha3)!.continentCode;

  const known = progress?.[mode.topic] ?? [];
  return (
    <>
      <div className={styles.status}>
        <p>{progress ? <KnownCount topic={mode.topic} known={known} total={countries.length} /> : INVITE}</p>
        {progress && <ProgressLegend />}
      </div>

      <Globe
        label={`Globo terráqueo. Al frente está ${continent.name}.`}
        countries={countries}
        tones={Object.fromEntries(known.map((p) => [p.isoAlpha3, progressTone(p)]))}
        countryTone={progress ? "unknown" : "known"}
        landTone={progress ? "unknown" : "known"}
        target={{ frame: { ...CONTINENT_FRAMES[flight.to], radius: 90 } }}
        targetKey={`${flight.to}-${flight.number}`}
        onTurn={(isoAlpha3) => {
          const facing = continentOf(isoAlpha3);
          if (facing !== continent.code) choose({ continente: facing });
        }}
        onSelect={(isoAlpha3) => goTo(continentOf(isoAlpha3))}
        inPage
      />

      <section className={styles.panel}>
        <fieldset className={styles.modes}>
          <legend>¿Cómo quieres jugar?</legend>
          {MODES.map((m) => (
            <label key={m.id} className={styles.mode}>
              <input
                type="radio"
                name="modo"
                value={m.id}
                checked={m.id === mode.id}
                onChange={() => choose({ modo: m.id })}
              />
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {m.icon}
              </svg>
              {m.name}
            </label>
          ))}
        </fieldset>
        <p className={styles.description}>{mode.description}</p>
        <fieldset className={styles.continents}>
          <legend>¿En qué continente?</legend>
          {continents.map((c) => (
            <label key={c.code} className={styles.continent}>
              <input
                type="radio"
                name="continente"
                value={c.code}
                checked={c.code === continent.code}
                onChange={() => goTo(c.code)}
              />
              {c.name}
            </label>
          ))}
        </fieldset>
        <Link href={`${mode.path}/${continent.code}`} className={`${buttons.primary} ${styles.play}`}>
          Jugar en {continent.name}
        </Link>
      </section>
    </>
  );
}

const INVITE =
  "Aprende las capitales y banderas del mundo jugando. Gira el globo y elige un continente.";

function KnownCount({
  topic,
  known,
  total,
}: {
  topic: MasteryTopic;
  known: CountryProgress[];
  total: number;
}) {
  const count = known.filter((p) => p.level > 0).length;
  const what = topic === "flag" ? "banderas" : "capitales";
  if (count === 0) return <>Todavía no conoces ninguna de las {total} {what}. Gira el globo.</>;
  return (
    <>
      Ya conoces {count} de {total} {what}. Gira el globo.
    </>
  );
}
