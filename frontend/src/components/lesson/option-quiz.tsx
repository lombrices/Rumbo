"use client";

import { useEffect, useEffectEvent } from "react";
import { FitText } from "@/components/fit-text";
import type { AtlasCountry } from "@/lib/atlas";
import type { QuizLesson, QuizOption, QuizQuestion } from "@/lib/lessons";
import { shuffle } from "@/lib/shuffle";
import { countryGlobe } from "./country-globe";
import { CapitalFact, FeedbackBar } from "./feedback-bar";
import { LessonScreen } from "./lesson-screen";
import styles from "./option-quiz.module.css";
import { Prompt } from "./prompt";
import { useLessonRun } from "./use-lesson-run";

interface OptionQuizProps {
  lesson: QuizLesson;
  countries: AtlasCountry[];
  /** El jugador tiene sesión: cada primer intento se guarda en su progreso. */
  saveProgress: boolean;
  /** Dónde se elige otro continente, en el mismo modo de juego. */
  homeHref: string;
}

/** Al repetir una pregunta fallada, las opciones salen en otro orden. */
const reshuffleOptions = (question: QuizQuestion): QuizQuestion => ({
  ...question,
  options: shuffle(question.options),
});

/** Lección de opción múltiple: Trivia y Banderas. */
export function OptionQuiz({ lesson, countries, saveProgress, homeHref }: OptionQuizProps) {
  const run = useLessonRun({ lesson, saveProgress, prepareRetry: reshuffleOptions });
  const { turn, chosenId, answered, correct } = run;

  function choose(id: string) {
    if (turn) run.choose(id, turn.question.type);
  }

  // Atajos de teclado: 1-4 eligen una opción y Enter continúa.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (!turn || event.metaKey || event.ctrlKey || event.altKey) return;
    const option = turn.question.options[Number(event.key) - 1];
    if (option) choose(option.id);
  });
  useEffect(() => {
    if (!turn || answered) return;
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [turn, answered]);

  return (
    <LessonScreen
      lesson={lesson}
      run={run}
      countries={countries}
      saveProgress={saveProgress}
      homeHref={homeHref}
      question={
        turn && {
          prompt: <QuestionPrompt question={turn.question} />,
          globe: countryGlobe(
            run,
            lesson.continent.code,
            turn.question.type === "country-to-capital",
          ),
          panel: (
            <div className={styles.quiz}>
              <ul key={turn.key} className={styles.options}>
                {turn.question.options.map((option, i) => (
                  <li key={option.id}>
                    <Option
                      option={option}
                      labels={turn.question.options.map((o) => o.label)}
                      shortcut={i + 1}
                      result={
                        !answered
                          ? null
                          : option.id === turn.question.correctOptionId
                            ? "right"
                            : option.id === chosenId
                              ? "wrong"
                              : "dimmed"
                      }
                      onChoose={() => choose(option.id)}
                    />
                  </li>
                ))}
              </ul>
              <FeedbackBar
                action={!answered ? null : run.isLast ? "Ver resultado" : "Continuar"}
                onAction={run.next}
              >
                {answered &&
                  (correct ? <strong>¡Correcto!</strong> : <Solution question={turn.question} />)}
              </FeedbackBar>
            </div>
          ),
        }
      }
    />
  );
}

function QuestionPrompt({ question }: { question: QuizQuestion }) {
  const { country, capital } = question;
  if (question.type === "country-to-capital") {
    return (
      <Prompt
        lead="¿Cuál es la capital de"
        name={`${country.name}?`}
        flagCode={country.flagCode}
      />
    );
  }
  if (question.type === "flag-to-country") {
    return <Prompt lead="¿De qué país es esta bandera?" flagCode={country.flagCode} />;
  }
  return <Prompt lead="¿De qué país es capital" name={`${capital}?`} />;
}

function Solution({ question }: { question: QuizQuestion }) {
  if (question.type !== "flag-to-country") return <CapitalFact question={question} />;
  return (
    <p>
      Es la bandera de <b>{question.country.name}</b>.
    </p>
  );
}

interface OptionProps {
  option: QuizOption;
  /** Los textos de todas las opciones, para que queden del mismo tamaño. */
  labels: string[];
  /** Número de la tecla que la elige. */
  shortcut: number;
  /** Cómo quedó después de responder. */
  result: "right" | "wrong" | "dimmed" | null;
  onChoose: () => void;
}

function Option({ option, labels, shortcut, result, onChoose }: OptionProps) {
  return (
    <button
      type="button"
      className={`${styles.option} ${result ? styles[result] : ""}`}
      onClick={onChoose}
      disabled={result !== null}
    >
      <span className={styles.shortcut} aria-hidden="true">
        {shortcut}
      </span>
      {option.flagCode && (
        <span className={`fi fi-${option.flagCode} ${styles.flag}`} aria-hidden="true" />
      )}
      <span className={styles.label}>
        <FitText like={labels}>{option.label}</FitText>
      </span>
      {result === "right" && (
        <svg viewBox="0 0 20 20" role="img" aria-label="Respuesta correcta">
          <path d="M3.5 10.5L8 15L16.5 5.5" />
        </svg>
      )}
      {result === "wrong" && (
        <svg viewBox="0 0 20 20" role="img" aria-label="Tu respuesta">
          <path d="M4.5 4.5L15.5 15.5M15.5 4.5L4.5 15.5" />
        </svg>
      )}
    </button>
  );
}
