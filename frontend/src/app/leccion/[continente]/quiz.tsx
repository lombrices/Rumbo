"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { QuizLesson, QuizOption, QuizQuestion } from "@/lib/lessons";
import styles from "../leccion.module.css";

interface Answer {
  question: QuizQuestion;
  chosenId: string;
  correct: boolean;
}

export function Quiz({ lesson }: { lesson: QuizLesson }) {
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [chosenId, setChosenId] = useState<string | null>(null);

  const total = lesson.questions.length;
  const finished = answers.length === total && chosenId === null;
  const question = finished ? null : lesson.questions[answers.length];

  function choose(option: QuizOption) {
    if (!question || chosenId !== null) return;
    setChosenId(option.id);
  }

  function next() {
    if (!question || chosenId === null) return;
    setAnswers((prev) => [
      ...prev,
      { question, chosenId, correct: chosenId === question.correctOptionId },
    ]);
    setChosenId(null);
  }

  // Atajos de teclado: 1-4 eligen una opción y Enter continúa.
  useEffect(() => {
    if (!question || chosenId !== null) return;
    const { options } = question;
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const option = options[Number(event.key) - 1];
      if (option) setChosenId(option.id);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [question, chosenId]);

  if (finished) {
    return <Results lesson={lesson} answers={answers} />;
  }

  const current = question as QuizQuestion;
  const answered = chosenId !== null;
  const correct = chosenId === current.correctOptionId;
  const progress = (answers.length + (answered ? 1 : 0)) / total;

  return (
    <div className={styles.quiz}>
      <header className={styles.quizHeader}>
        <Link href="/leccion" className={styles.close} aria-label="Salir de la lección">
          ✕
        </Link>
        <div
          className={styles.progress}
          role="progressbar"
          aria-label="Avance de la lección"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={answers.length + (answered ? 1 : 0)}
        >
          <div className={styles.progressFill} style={{ width: `${progress * 100}%` }} />
        </div>
        <span className={styles.counter}>
          {answers.length + 1}/{total}
        </span>
      </header>

      <section className={styles.prompt}>
        <QuestionPrompt question={current} />
      </section>

      <ul className={styles.options}>
        {current.options.map((option, i) => {
          const state = !answered
            ? ""
            : option.id === current.correctOptionId
              ? styles.optionCorrect
              : option.id === chosenId
                ? styles.optionWrong
                : styles.optionDimmed;
          return (
            <li key={option.id}>
              <button
                type="button"
                className={`${styles.option} ${state}`}
                onClick={() => choose(option)}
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

      <footer
        className={`${styles.feedback} ${answered ? (correct ? styles.feedbackCorrect : styles.feedbackWrong) : ""}`}
      >
        <div aria-live="polite" className={styles.feedbackText}>
          {answered &&
            (correct ? (
              <strong>¡Correcto!</strong>
            ) : (
              <>
                <strong>Respuesta correcta:</strong>
                <span>
                  {current.capital} es la capital de {current.country.name}.
                </span>
              </>
            ))}
        </div>
        <button
          type="button"
          className={styles.primaryButton}
          onClick={next}
          disabled={!answered}
          // Enter continúa: el botón recibe el foco al responder.
          ref={(el) => {
            if (el && answered) el.focus();
          }}
        >
          {answers.length + 1 === total ? "Ver resultado" : "Continuar"}
        </button>
      </footer>
    </div>
  );
}

function QuestionPrompt({ question }: { question: QuizQuestion }) {
  if (question.type === "country-to-capital") {
    return (
      <>
        <span
          className={`fi fi-${question.country.flagCode} ${styles.promptFlag}`}
          role="img"
          aria-label={`Bandera de ${question.country.name}`}
        />
        <p className={styles.promptLabel}>¿Cuál es la capital de</p>
        <h1 className={styles.promptSubject}>{question.country.name}?</h1>
      </>
    );
  }
  return (
    <>
      <p className={styles.promptLabel}>¿De qué país es capital</p>
      <h1 className={styles.promptSubject}>{question.capital}?</h1>
    </>
  );
}

function Results({ lesson, answers }: { lesson: QuizLesson; answers: Answer[] }) {
  const router = useRouter();
  const [loading, startTransition] = useTransition();
  const score = answers.filter((a) => a.correct).length;
  const missed = answers.filter((a) => !a.correct);
  const ratio = score / answers.length;
  const message =
    ratio === 1
      ? "¡Perfecto! No fallaste ninguna."
      : ratio >= 0.7
        ? "¡Muy bien! Vas por buen rumbo."
        : ratio >= 0.4
          ? "Buen comienzo. Repasa las que fallaste."
          : "Cada lección suma. ¡Inténtalo otra vez!";

  return (
    <div className={styles.results}>
      <p className={styles.resultsKicker}>Lección de {lesson.continent.name} completada</p>
      <p className={styles.score}>
        <span className={styles.scoreValue}>{score}</span>
        <span className={styles.scoreTotal}>/{answers.length}</span>
      </p>
      <p className={styles.resultsMessage}>{message}</p>

      {missed.length > 0 && (
        <section className={styles.missed}>
          <h2>Para repasar</h2>
          <ul>
            {missed.map(({ question }) => (
              <li key={question.id}>
                <span className={`fi fi-${question.country.flagCode}`} aria-hidden />
                <span>
                  <strong>{question.country.name}</strong>: {question.capital}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={styles.resultsActions}>
        <button
          type="button"
          className={styles.primaryButton}
          disabled={loading}
          onClick={() => startTransition(() => router.refresh())}
        >
          {loading ? "Preparando…" : "Jugar otra vez"}
        </button>
        <Link href="/leccion" className={styles.secondaryButton}>
          Elegir otro continente
        </Link>
      </div>
    </div>
  );
}
