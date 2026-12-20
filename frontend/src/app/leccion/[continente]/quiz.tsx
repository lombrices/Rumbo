"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useEffectEvent, useId, useState, useTransition } from "react";
import type { QuizLesson, QuizOption, QuizQuestion } from "@/lib/lessons";
import { MAX_LEVEL } from "@/lib/mastery";
import styles from "../leccion.module.css";
import { recordAnswer } from "./actions";

interface Answer {
  question: QuizQuestion;
  chosenId: string;
  correct: boolean;
}

/** Una vuelta de la lección: la pregunta original o un reintento de una fallada. */
interface Turn {
  key: string;
  question: QuizQuestion;
  retry: boolean;
}

interface QuizProps {
  lesson: QuizLesson;
  /** El jugador tiene sesión: cada primer intento se guarda en su progreso. */
  saveProgress: boolean;
  loginUrl: string;
}

export function Quiz({ lesson, saveProgress, loginUrl }: QuizProps) {
  const [queue, setQueue] = useState<Turn[]>(() =>
    lesson.questions.map((question) => ({ key: question.id, question, retry: false })),
  );
  const [position, setPosition] = useState(0);
  const [chosenId, setChosenId] = useState<string | null>(null);
  // Primer intento de cada pregunta: es lo que cuenta para el puntaje y el dominio.
  const [answers, setAnswers] = useState<Answer[]>([]);
  // Preguntas ya acertadas (a la primera o en un reintento).
  const [cleared, setCleared] = useState(0);
  const [levels, setLevels] = useState<Record<string, number>>({});
  const [saveFailed, setSaveFailed] = useState(false);

  const total = lesson.questions.length;
  const turn = position < queue.length ? queue[position] : null;

  function choose(option: QuizOption) {
    if (!turn || chosenId !== null) return;
    const { question } = turn;
    setChosenId(option.id);
    if (turn.retry) return;

    setAnswers((prev) => [
      ...prev,
      { question, chosenId: option.id, correct: option.id === question.correctOptionId },
    ]);
    if (saveProgress) {
      recordAnswer({
        lessonId: lesson.id,
        isoAlpha3: question.country.isoAlpha3,
        questionType: question.type,
        chosenOptionId: option.id,
      })
        .then((result) => setLevels((prev) => ({ ...prev, [result.isoAlpha3]: result.level })))
        .catch(() => setSaveFailed(true));
    }
  }

  function next() {
    if (!turn || chosenId === null) return;
    if (chosenId === turn.question.correctOptionId) {
      setCleared((n) => n + 1);
    } else {
      // Lo fallado vuelve al final de la lección, con las opciones en otro orden.
      setQueue((prev) => [
        ...prev,
        {
          key: `${turn.question.id}-${prev.length}`,
          question: { ...turn.question, options: shuffle(turn.question.options) },
          retry: true,
        },
      ]);
    }
    setPosition((p) => p + 1);
    setChosenId(null);
  }

  // Atajos de teclado: 1-4 eligen una opción y Enter continúa.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (!turn || event.metaKey || event.ctrlKey || event.altKey) return;
    const option = turn.question.options[Number(event.key) - 1];
    if (option) choose(option);
  });
  useEffect(() => {
    if (!turn || chosenId !== null) return;
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [turn, chosenId]);

  if (!turn) {
    return (
      <Results
        lesson={lesson}
        answers={answers}
        levels={levels}
        saveProgress={saveProgress}
        saveFailed={saveFailed}
        loginUrl={loginUrl}
      />
    );
  }

  const current = turn.question;
  const answered = chosenId !== null;
  const correct = chosenId === current.correctOptionId;
  const done = cleared + (answered && correct ? 1 : 0);
  const isLast = position === queue.length - 1 && (!answered || correct);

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
          aria-valuenow={done}
        >
          <div className={styles.progressFill} style={{ width: `${(done / total) * 100}%` }} />
        </div>
        <span className={styles.counter}>
          {done}/{total}
        </span>
      </header>

      <section className={styles.prompt}>
        {turn.retry ? (
          <span className={`${styles.tag} ${styles.tagRetry}`}>Otra vez</span>
        ) : (
          current.isReview && <span className={`${styles.tag} ${styles.tagReview}`}>Repaso</span>
        )}
        <QuestionPrompt question={current} />
      </section>

      <ul key={turn.key} className={styles.options}>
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
          {isLast ? "Ver resultado" : "Continuar"}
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

interface ResultsProps {
  lesson: QuizLesson;
  answers: Answer[];
  levels: Record<string, number>;
  saveProgress: boolean;
  saveFailed: boolean;
  loginUrl: string;
}

function Results({ lesson, answers, levels, saveProgress, saveFailed, loginUrl }: ResultsProps) {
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
          ? saveProgress
            ? "Buen comienzo. Las que fallaste volverán pronto."
            : "Buen comienzo. Repasa las que fallaste."
          : "Cada lección suma. ¡Inténtalo otra vez!";
  return (
    <div className={styles.results}>
      <p className={styles.resultsKicker}>Lección de {lesson.continent.name} completada</p>
      <p className={styles.score}>
        <span className={styles.scoreValue}>{score}</span>
        <span className={styles.scoreTotal}>/{answers.length}</span>
      </p>
      <p className={styles.resultsMessage}>{message}</p>

      {saveProgress ? (
        <section className={styles.mastery}>
          <h2 className={styles.masteryTitle}>
            Tu dominio
            <HelpTip label="¿Qué significan los puntos?">
              Cada capital tiene {MAX_LEVEL} puntos. Si aciertas a la primera, ganas un punto y
              tarda más en volver. Si fallas, pierdes dos y vuelve pronto para repasarla.
            </HelpTip>
          </h2>
          <MasteryList
            title="Para repasar"
            answers={missed}
            levels={levels}
            showCapital
          />
          <MasteryList
            title="Acertaste"
            answers={answers.filter((a) => a.correct)}
            levels={levels}
          />
          {saveFailed && (
            <p className={styles.saveError}>
              Algunas respuestas no se pudieron guardar. Revisa que el backend esté corriendo.
            </p>
          )}
        </section>
      ) : (
        <>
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
          <p className={styles.saveNotice}>
            <a href={loginUrl}>Entra con Google</a> para guardar tu avance: así las capitales que
            fallas vuelven más seguido y las que ya sabes, menos.
          </p>
        </>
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

/** Signo de interrogación con una explicación: aparece al pasar el mouse, con el foco o al tocarlo. */
function HelpTip({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span
      className={`${styles.helpTip} ${open ? styles.helpTipOpen : ""}`}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className={styles.helpButton}
        aria-label={label}
        aria-describedby={id}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      >
        ?
      </button>
      <span role="tooltip" id={id} className={styles.helpBubble}>
        {children}
      </span>
    </span>
  );
}

function MasteryList({
  title,
  answers,
  levels,
  showCapital = false,
}: {
  title: string;
  answers: Answer[];
  levels: Record<string, number>;
  showCapital?: boolean;
}) {
  if (answers.length === 0) return null;
  return (
    <>
      <h3 className={styles.masteryGroup}>{title}</h3>
      <ul>
        {answers.map(({ question }) => {
          const level = levels[question.country.isoAlpha3];
          return (
            <li key={question.id}>
              <span className={`fi fi-${question.country.flagCode}`} aria-hidden />
              <span className={styles.masteryName}>
                <strong>{question.country.name}</strong>
                {showCapital && <>: {question.capital}</>}
              </span>
              {level !== undefined && <MasteryLevel level={level} />}
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Nombre del nivel de dominio, para que los puntos se entiendan sin leyenda. */
function levelName(level: number): string {
  if (level === 0) return "Por aprender";
  if (level <= 2) return "Aprendiendo";
  if (level < MAX_LEVEL) return "Casi la sabes";
  return "Dominada";
}

/** Nivel de dominio con su nombre y puntos llenos de 0 a 5; el color acompaña al texto. */
function MasteryLevel({ level }: { level: number }) {
  const tone =
    level === 0
      ? styles.levelNone
      : level <= 2
        ? styles.levelLow
        : level < MAX_LEVEL
          ? styles.levelMid
          : styles.levelHigh;
  return (
    <span className={`${styles.level} ${tone}`} title={`Dominio ${level} de ${MAX_LEVEL}`}>
      <span className={styles.levelName}>{levelName(level)}</span>
      <span className={styles.levelDots} aria-label={`${level} de ${MAX_LEVEL} puntos`} role="img">
        {Array.from({ length: MAX_LEVEL }, (_, i) => (
          <span key={i} className={`${styles.levelDot} ${i < level ? styles.levelDotOn : ""}`} />
        ))}
      </span>
    </span>
  );
}

/** Fisher-Yates sobre una copia. */
function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
