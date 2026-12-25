"use client";

import { useState } from "react";
import { CapitalFact, FeedbackBar } from "@/components/lesson/feedback-bar";
import { LessonScreen, type QuestionGlobe } from "@/components/lesson/lesson-screen";
import { Prompt } from "@/components/lesson/prompt";
import { useLessonRun } from "@/components/lesson/use-lesson-run";
import type { AtlasCountry } from "@/lib/atlas";
import { CONTINENT_FRAMES } from "@/lib/globe/frames";
import { bearing, distanceKm, formatKm, type GeoPoint, windName } from "@/lib/globe/geo";
import type { MapLesson } from "@/lib/lessons";
import styles from "./mapa.module.css";

interface MapQuizProps {
  lesson: MapLesson;
  countries: AtlasCountry[];
  /** El jugador tiene sesión: cada primer intento se guarda en su progreso. */
  saveProgress: boolean;
}

/**
 * "¿Dónde está Budapest?": el jugador toca un país y confirma. La confirmación
 * evita que un toque impreciso en un país chico cuente como error.
 */
export function MapQuiz({ lesson, countries, saveProgress }: MapQuizProps) {
  const run = useLessonRun({ lesson, saveProgress });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { turn, chosenId, answered, correct } = run;
  const { code } = lesson.continent;

  const goal = countries.find((c) => c.isoAlpha3 === turn?.question.country.isoAlpha3);
  const touched = countries.find((c) => c.isoAlpha3 === chosenId);

  function next() {
    run.next();
    setSelectedId(null);
  }

  function globe(turnKey: string): QuestionGlobe {
    const base = { zoomButtons: true, target: { frame: CONTINENT_FRAMES[code] }, targetKey: turnKey };
    if (!answered || !goal || !chosenId) {
      const tones: QuestionGlobe["tones"] = selectedId ? { [selectedId]: "selected" } : {};
      return { ...base, tones, onSelect: setSelectedId };
    }
    const goalId = goal.isoAlpha3;
    if (correct) return { ...base, tones: { [goalId]: "right" }, flagId: goalId };
    return {
      ...base,
      tones: { [chosenId]: "wrong", [goalId]: "right" },
      flagId: goalId,
      routes: [{ from: chosenId, to: goalId, dotted: true }],
      target: { countryIds: [chosenId, goalId] },
      targetKey: `${turnKey}-answered`,
    };
  }

  return (
    <LessonScreen
      lesson={lesson}
      run={run}
      countries={countries}
      saveProgress={saveProgress}
      homeHref={`/?modo=mapa&continente=${code}`}
      question={
        turn && {
          prompt: <Prompt lead="¿Dónde está" name={`${turn.question.capital}?`} />,
          globe: globe(turn.key),
          panel: (
            <div className={styles.quiz}>
              <FeedbackBar
                action={!answered ? "Comprobar" : run.isLast ? "Ver resultado" : "Continuar"}
                onAction={answered ? next : () => selectedId && run.choose(selectedId, "map")}
                disabled={!answered && selectedId === null}
              >
                {!answered && (
                  <>
                    <strong className={styles.hint}>
                      {selectedId ? "¿Es este?" : "Toca el país en el globo"}
                    </strong>
                    <p className={styles.help}>
                      {selectedId
                        ? "También puedes tocar otro."
                        : "Gíralo y acércalo para ver los más chicos."}
                    </p>
                  </>
                )}
                {answered && correct && (
                  <>
                    <strong>{turn.retry ? "¡Ahí está!" : "¡A la primera!"}</strong>
                    <CapitalFact question={turn.question} />
                  </>
                )}
                {answered && !correct && touched && goal && (
                  <>
                    <Detour from={touched} to={goal} />
                    <p className={styles.help}>Tocaste {touched.name}.</p>
                    <CapitalFact question={turn.question} />
                  </>
                )}
              </FeedbackBar>
            </div>
          ),
        }
      }
    />
  );
}

/** Cuánto faltó y hacia dónde, con una flecha. */
function Detour({ from, to }: { from: GeoPoint; to: GeoPoint }) {
  const degrees = bearing(from, to);
  return (
    <div className={styles.detour}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="31" />
        <path d="M32 8L48 34H38V54H26V34H16Z" transform={`rotate(${degrees} 32 32)`} />
      </svg>
      <p>
        <strong>{formatKm(distanceKm(from, to))}</strong> hacia el {windName(degrees)}
      </p>
    </div>
  );
}
