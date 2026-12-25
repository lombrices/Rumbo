"use client";

import { type ReactNode, useState } from "react";
import { Globe, type GlobeProps } from "@/components/globe/globe";
import type { AtlasCountry } from "@/lib/atlas";
import type { Lesson } from "@/lib/lessons";
import styles from "./lesson.module.css";
import { LessonHeader } from "./lesson-header";
import { ResultsPanel, ResultsTitle, resultsGlobe } from "./results";
import type { LessonRun } from "./use-lesson-run";

/** Lo que el globo muestra en una pregunta. */
export type QuestionGlobe = Pick<
  GlobeProps,
  "tones" | "routes" | "flagId" | "target" | "targetKey" | "onSelect" | "zoomButtons"
>;

interface LessonScreenProps {
  lesson: Lesson;
  run: LessonRun;
  /** Los países del continente de la lección. */
  countries: AtlasCountry[];
  /** El jugador tiene sesión: el resultado muestra su dominio. */
  saveProgress: boolean;
  /** Dónde se elige otro continente, en el mismo modo de juego. */
  homeHref: string;
  /** La pregunta del turno; `null` cuando ya no quedan. */
  question: { prompt: ReactNode; globe: QuestionGlobe; panel: ReactNode } | null;
}

/**
 * La pantalla de todos los modos: la pregunta, el globo y el panel. El resultado
 * usa la misma, para que el globo siga desde donde quedó.
 */
export function LessonScreen({
  lesson,
  run,
  countries,
  saveProgress,
  homeHref,
  question,
}: LessonScreenProps) {
  const [shownId, setShownId] = useState<string | null>(null);
  const results = { lesson, countries, saveProgress, homeHref, ...run.summary };
  const globe = question?.globe ?? resultsGlobe(lesson, run.summary.answers, shownId);
  return (
    <div className={`${styles.screen} ${question ? "" : styles.finished}`}>
      <p className={styles.brand}>Rumbo</p>
      <div className={styles.top}>
        {question ? (
          <>
            <LessonHeader run={run} homeHref={homeHref} />
            {question.prompt}
          </>
        ) : (
          <ResultsTitle {...results} />
        )}
      </div>
      <Globe
        label="Globo terráqueo."
        countries={countries}
        countryTone="playable"
        landTone="outside"
        {...globe}
      />
      <section className={styles.panel}>
        {question?.panel ?? (
          <ResultsPanel
            {...results}
            shownId={shownId}
            onShow={(id) => setShownId(id === shownId ? null : id)}
          />
        )}
      </section>
    </div>
  );
}
