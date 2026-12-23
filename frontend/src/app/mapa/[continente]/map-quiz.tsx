"use client";

import { useState } from "react";
import { FeedbackBar } from "@/components/lesson/feedback-bar";
import lessonStyles from "@/components/lesson/lesson.module.css";
import { LessonHeader, TurnTag } from "@/components/lesson/lesson-header";
import { Results } from "@/components/lesson/results";
import { useLessonRun } from "@/components/lesson/use-lesson-run";
import type { MapLesson } from "@/lib/lessons";
import type { ContinentMap } from "@/lib/map";
import { WorldMap } from "./world-map";
import styles from "./mapa.module.css";

interface MapQuizProps {
  lesson: MapLesson;
  map: ContinentMap;
  /** El jugador tiene sesión: cada primer intento se guarda en su progreso. */
  saveProgress: boolean;
}

const HOME = "/?modo=mapa";

/**
 * "¿Dónde está Budapest?": el jugador toca un país y confirma. La confirmación
 * evita que un toque impreciso en un país chico cuente como error.
 */
export function MapQuiz({ lesson, map, saveProgress }: MapQuizProps) {
  const run = useLessonRun({ lesson, saveProgress });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { turn, chosenId, answered, correct } = run;

  if (!turn) {
    return (
      <Results lesson={lesson} saveProgress={saveProgress} homeHref={HOME} {...run.summary} />
    );
  }

  const { country, capital } = turn.question;
  const chosenName = map.countries.find((c) => c.isoAlpha3 === chosenId)?.name;

  function next() {
    run.next();
    setSelectedId(null);
  }

  return (
    <div className={styles.game}>
      <LessonHeader done={run.done} total={run.total} homeHref={HOME} />

      <section className={`${lessonStyles.prompt} ${styles.prompt}`}>
        <TurnTag turn={turn} />
        <h1 className={styles.question}>
          ¿Dónde está <span>{capital}</span>?
        </h1>
      </section>

      <WorldMap
        map={map}
        turnKey={turn.key}
        selectedId={selectedId}
        answer={answered ? { chosenId: chosenId!, correctId: country.isoAlpha3 } : null}
        onSelect={setSelectedId}
      />

      <div className={styles.feedback}>
        <FeedbackBar
          tone={answered ? (correct ? "correct" : "wrong") : null}
          action={!answered ? "Comprobar" : run.isLast ? "Ver resultado" : "Continuar"}
          onAction={answered ? next : () => selectedId && run.choose(selectedId)}
          disabled={!answered && selectedId === null}
        >
          {answered ? (
            <>
              <strong>{correct ? "¡Correcto!" : `Tocaste ${chosenName}.`}</strong>
              <span>
                {capital} es la capital de {country.name}.
              </span>
            </>
          ) : (
            <span className={styles.hint}>
              {selectedId ? "¿Es este? También puedes tocar otro." : "Toca el país en el mapa."}
            </span>
          )}
        </FeedbackBar>
      </div>
    </div>
  );
}
