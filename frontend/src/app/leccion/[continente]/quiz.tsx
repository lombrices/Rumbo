"use client";

import { useEffect, useEffectEvent } from "react";
import { FeedbackBar } from "@/components/lesson/feedback-bar";
import lessonStyles from "@/components/lesson/lesson.module.css";
import { LessonHeader, TurnTag } from "@/components/lesson/lesson-header";
import { Results } from "@/components/lesson/results";
import { useLessonRun } from "@/components/lesson/use-lesson-run";
import type { QuizLesson, QuizQuestion } from "@/lib/lessons";
import { shuffle } from "@/lib/shuffle";
import styles from "./quiz.module.css";

interface QuizProps {
  lesson: QuizLesson;
  /** El jugador tiene sesión: cada primer intento se guarda en su progreso. */
  saveProgress: boolean;
}

/** Al repetir una pregunta fallada, las opciones salen en otro orden. */
const reshuffleOptions = (question: QuizQuestion): QuizQuestion => ({
  ...question,
  options: shuffle(question.options),
});

export function Quiz({ lesson, saveProgress }: QuizProps) {
  const run = useLessonRun({ lesson, saveProgress, prepareRetry: reshuffleOptions });
  const { turn, chosenId, answered, correct, choose } = run;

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

  if (!turn) {
    return (
      <Results lesson={lesson} saveProgress={saveProgress} homeHref="/" {...run.summary} />
    );
  }

  const { question } = turn;

  return (
    <div className={lessonStyles.quiz}>
      <LessonHeader done={run.done} total={run.total} homeHref="/" />

      <section className={lessonStyles.prompt}>
        <TurnTag turn={turn} />
        <QuestionPrompt question={question} />
      </section>

      <ul key={turn.key} className={styles.options}>
        {question.options.map((option, i) => {
          const state = !answered
            ? ""
            : option.id === question.correctOptionId
              ? styles.optionCorrect
              : option.id === chosenId
                ? styles.optionWrong
                : styles.optionDimmed;
          return (
            <li key={option.id}>
              <button
                type="button"
                className={`${styles.option} ${state}`}
                onClick={() => choose(option.id)}
                disabled={answered}
              >
                <span className={styles.optionKey} aria-hidden>
                  {i + 1}
                </span>
                {option.flagCode && (
                  <span className={`fi fi-${option.flagCode} ${styles.optionFlag}`} aria-hidden />
                )}
                <span>{option.label}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <FeedbackBar
        tone={answered ? (correct ? "correct" : "wrong") : null}
        action={run.isLast ? "Ver resultado" : "Continuar"}
        onAction={run.next}
        disabled={!answered}
      >
        {answered &&
          (correct ? (
            <strong>¡Correcto!</strong>
          ) : (
            <>
              <strong>Respuesta correcta:</strong>
              <span>
                {question.capital} es la capital de {question.country.name}.
              </span>
            </>
          ))}
      </FeedbackBar>
    </div>
  );
}

function QuestionPrompt({ question }: { question: QuizQuestion }) {
  if (question.type === "country-to-capital") {
    return (
      <>
        <span
          className={`fi fi-${question.country.flagCode} ${lessonStyles.promptFlag}`}
          role="img"
          aria-label={`Bandera de ${question.country.name}`}
        />
        <p className={lessonStyles.promptLabel}>¿Cuál es la capital de</p>
        <h1 className={lessonStyles.promptSubject}>{question.country.name}?</h1>
      </>
    );
  }
  return (
    <>
      <p className={lessonStyles.promptLabel}>¿De qué país es capital</p>
      <h1 className={lessonStyles.promptSubject}>{question.capital}?</h1>
    </>
  );
}
