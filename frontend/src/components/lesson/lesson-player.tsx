"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useId,
  useState,
  useTransition,
} from "react";
import { completeLesson, submitAnswer } from "@/app/actions/lessons";
import type {
  AnswerResult,
  ChoiceQuestion,
  Lesson,
  Question,
  QuizOption,
  WriteQuestion,
} from "@/lib/lessons";
import { MAX_LEVEL } from "@/lib/mastery";
import styles from "./lesson.module.css";

/** Primer intento de una pregunta: es lo que cuenta para el puntaje y el dominio. */
interface Answer {
  question: Question;
  correct: boolean;
}

/** Una vuelta de la lección: la pregunta original o un reintento de una fallada. */
interface Turn {
  key: string;
  question: Question;
  retry: boolean;
}

/** Lo que respondió el jugador en la vuelta actual. */
type Response =
  | { kind: "choice"; chosenId: string; correct: boolean }
  | { kind: "write"; typed: string; result: AnswerResult };

interface LessonPlayerProps {
  lesson: Lesson;
  /** El jugador tiene sesión: cada primer intento se guarda en su progreso. */
  saveProgress: boolean;
}

/** Juega una lección (del camino o de repaso): opción múltiple y escribir la capital. */
export function LessonPlayer({ lesson, saveProgress }: LessonPlayerProps) {
  const [queue, setQueue] = useState<Turn[]>(() =>
    lesson.questions.map((question) => ({ key: question.id, question, retry: false })),
  );
  const [position, setPosition] = useState(0);
  const [response, setResponse] = useState<Response | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  // Preguntas ya acertadas (a la primera o en un reintento).
  const [cleared, setCleared] = useState(0);
  const [levels, setLevels] = useState<Record<string, number>>({});
  const [saveFailed, setSaveFailed] = useState(false);

  const total = lesson.questions.length;
  const turn = position < queue.length ? queue[position] : null;

  function recordFirstAttempt(question: Question, correct: boolean) {
    setAnswers((prev) => [...prev, { question, correct }]);
  }

  function rememberLevel(result: AnswerResult) {
    const { level } = result;
    if (level !== null) setLevels((prev) => ({ ...prev, [result.isoAlpha3]: level }));
  }

  function choose(question: ChoiceQuestion, option: QuizOption) {
    if (!turn || response !== null) return;
    const correct = option.id === question.correctOptionId;
    setResponse({ kind: "choice", chosenId: option.id, correct });
    if (turn.retry) return;

    recordFirstAttempt(question, correct);
    if (saveProgress) {
      submitAnswer({
        lessonId: lesson.id,
        isoAlpha3: question.country.isoAlpha3,
        questionType: question.type,
        chosenOptionId: option.id,
      })
        .then(rememberLevel)
        .catch(() => setSaveFailed(true));
    }
  }

  /** Lo escrito lo revisa el backend (con o sin sesión); con sesión, además lo guarda. */
  async function write(question: WriteQuestion, typed: string): Promise<boolean> {
    if (!turn || response !== null) return false;
    let result: AnswerResult;
    try {
      result = await submitAnswer({
        lessonId: lesson.id,
        isoAlpha3: question.country.isoAlpha3,
        questionType: "write-capital",
        typedAnswer: typed,
      });
    } catch {
      return false;
    }
    setResponse({ kind: "write", typed, result });
    if (!turn.retry) {
      recordFirstAttempt(question, result.correct);
      rememberLevel(result);
    }
    return true;
  }

  const correct =
    response === null
      ? false
      : response.kind === "choice"
        ? response.correct
        : response.result.correct;

  function next() {
    if (!turn || response === null) return;
    if (correct) {
      setCleared((n) => n + 1);
    } else {
      // Lo fallado vuelve al final de la lección (las opciones, en otro orden).
      const { question } = turn;
      setQueue((prev) => [
        ...prev,
        {
          key: `${question.id}-${prev.length}`,
          question:
            question.type === "write-capital"
              ? question
              : { ...question, options: shuffle(question.options) },
          retry: true,
        },
      ]);
    }
    setPosition((p) => p + 1);
    setResponse(null);
  }

  // Atajos de teclado en opción múltiple: 1-4 eligen una opción.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (!turn || turn.question.type === "write-capital") return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const option = turn.question.options[Number(event.key) - 1];
    if (option) choose(turn.question, option);
  });
  useEffect(() => {
    if (!turn || turn.question.type === "write-capital" || response !== null) return;
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [turn, response]);

  if (!turn) {
    return (
      <Results
        lesson={lesson}
        answers={answers}
        levels={levels}
        saveProgress={saveProgress}
        saveFailed={saveFailed}
      />
    );
  }

  const current = turn.question;
  const answered = response !== null;
  const done = cleared + (answered && correct ? 1 : 0);
  const isLast = position === queue.length - 1 && (!answered || correct);
  const pathHref = `/camino/${lesson.continent.code}`;

  return (
    <div className={styles.quiz}>
      <header className={styles.quizHeader}>
        <Link href={pathHref} className={styles.close} aria-label="Salir de la lección">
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

      {current.type === "write-capital" ? (
        <WriteAnswer
          key={turn.key}
          question={current}
          response={response?.kind === "write" ? response : null}
          onSubmit={(typed) => write(current, typed)}
          onNext={next}
          isLast={isLast}
        />
      ) : (
        <>
          <ul key={turn.key} className={styles.options}>
            {current.options.map((option, i) => {
              const chosenId = response?.kind === "choice" ? response.chosenId : null;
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
                    onClick={() => choose(current, option)}
                    disabled={answered}
                  >
                    <span className={styles.optionKey} aria-hidden>
                      {i + 1}
                    </span>
                    {option.flagCode && (
                      <span
                        className={`fi fi-${option.flagCode} ${styles.optionFlag}`}
                        aria-hidden
                      />
                    )}
                    <span>{option.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <Feedback
            tone={!answered ? null : correct ? "correct" : "wrong"}
            message={
              !answered ? null : correct ? (
                <strong>¡Correcto!</strong>
              ) : (
                <>
                  <strong>Respuesta correcta:</strong>
                  <span>
                    {current.capital} es la capital de {current.country.name}.
                  </span>
                </>
              )
            }
          >
            <ContinueButton answered={answered} isLast={isLast} onClick={next} />
          </Feedback>
        </>
      )}
    </div>
  );
}

/** Franja de respuesta, justo debajo de la pregunta, con el botón para seguir. */
function Feedback({
  tone,
  message,
  children,
}: {
  tone: "correct" | "almost" | "wrong" | null;
  message: ReactNode;
  children: ReactNode;
}) {
  const toneClass =
    tone === "correct"
      ? styles.feedbackCorrect
      : tone === "almost"
        ? styles.feedbackAlmost
        : tone === "wrong"
          ? styles.feedbackWrong
          : "";
  return (
    <footer className={`${styles.feedback} ${toneClass}`}>
      <div aria-live="polite" className={styles.feedbackText}>
        {message}
      </div>
      {children}
    </footer>
  );
}

function ContinueButton({
  answered,
  isLast,
  onClick,
}: {
  answered: boolean;
  isLast: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={styles.primaryButton}
      onClick={onClick}
      disabled={!answered}
      // Enter continúa: el botón recibe el foco al responder.
      ref={(el) => {
        if (el && answered) el.focus();
      }}
    >
      {isLast ? "Ver resultado" : "Continuar"}
    </button>
  );
}

/** Campo para escribir la capital, "Revisar" y "No lo sé"; después, el resultado. */
function WriteAnswer({
  question,
  response,
  onSubmit,
  onNext,
  isLast,
}: {
  question: WriteQuestion;
  response: Extract<Response, { kind: "write" }> | null;
  onSubmit: (typed: string) => Promise<boolean>;
  onNext: () => void;
  isLast: boolean;
}) {
  const [typed, setTyped] = useState("");
  const [checking, startChecking] = useTransition();
  const [failed, setFailed] = useState(false);
  const inputId = useId();

  function send(text: string) {
    setFailed(false);
    startChecking(async () => {
      if (!(await onSubmit(text))) setFailed(true);
    });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (response || checking || typed.trim() === "") return;
    send(typed);
  }

  const result = response?.result;
  const tone = result
    ? result.verdict === "almost"
      ? "almost"
      : result.correct
        ? "correct"
        : "wrong"
    : null;

  return (
    <>
      <form className={styles.writeForm} onSubmit={handleSubmit}>
        <label htmlFor={inputId} className={styles.visuallyHidden}>
          Capital de {question.country.name}
        </label>
        <input
          id={inputId}
          className={`${styles.writeInput} ${tone ? styles[`writeInput_${tone}`] : ""}`}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Escribe la capital"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={100}
          readOnly={response !== null || checking}
          autoFocus
        />
        {!response && (
          <div className={styles.writeActions}>
            <button
              type="button"
              className={styles.secondaryButton}
              disabled={checking}
              onClick={() => send("")}
            >
              No lo sé
            </button>
            <button
              type="submit"
              className={styles.primaryButton}
              disabled={checking || typed.trim() === ""}
            >
              {checking ? "Revisando…" : "Revisar"}
            </button>
          </div>
        )}
        {failed && (
          <p className={styles.saveError} role="alert">
            No se pudo revisar tu respuesta. Revisa tu conexión e inténtalo otra vez.
          </p>
        )}
      </form>
      {result && (
        <Feedback tone={tone} message={<WriteMessage question={question} result={result} />}>
          <ContinueButton answered isLast={isLast} onClick={onNext} />
        </Feedback>
      )}
    </>
  );
}

function WriteMessage({ question, result }: { question: WriteQuestion; result: AnswerResult }) {
  if (result.verdict === "almost") {
    return (
      <>
        <strong>¡Casi! Cuenta como acierto.</strong>
        <span>Se escribe {result.matchedCapital ?? result.capital}.</span>
      </>
    );
  }
  if (result.verdict === "correct") {
    return (
      <>
        <strong>¡Correcto!</strong>
        {result.matchedCapital && result.matchedCapital !== result.capital && (
          <span>
            {question.country.name} tiene más de una capital; la principal es {result.capital}.
          </span>
        )}
      </>
    );
  }
  return (
    <>
      <strong>Respuesta correcta:</strong>
      <span>
        {result.capital} es la capital de {question.country.name}.
      </span>
    </>
  );
}

function QuestionPrompt({ question }: { question: Question }) {
  if (question.type !== "capital-to-country") {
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
  lesson: Lesson;
  answers: Answer[];
  levels: Record<string, number>;
  saveProgress: boolean;
  saveFailed: boolean;
}

function Results({ lesson, answers, levels, saveProgress, saveFailed }: ResultsProps) {
  const router = useRouter();
  const [loading, startTransition] = useTransition();
  const { pathLesson } = lesson;
  // Con sesión, terminar una lección del camino abre la siguiente.
  const mustComplete = saveProgress && pathLesson !== null;
  const [completion, setCompletion] = useState<"saving" | "done" | "failed">(
    mustComplete ? "saving" : "done",
  );
  useEffect(() => {
    if (!mustComplete) return;
    completeLesson(pathLesson.key)
      .then(() => setCompletion("done"))
      .catch(() => setCompletion("failed"));
  }, [mustComplete, pathLesson]);
  const score = answers.filter((a) => a.correct).length;
  const missed = answers.filter((a) => !a.correct);
  const ratio = score / answers.length;
  const pathHref = `/camino/${lesson.continent.code}`;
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
      <p className={styles.resultsKicker}>
        {pathLesson
          ? `${pathLesson.unit.name} · ${pathLesson.title} completada`
          : `Repaso de ${lesson.continent.name} completado`}
      </p>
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
          <MasteryList title="Para repasar" answers={missed} levels={levels} showCapital />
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
            <Link href="/entrar">Inicia sesión</Link> para guardar tu avance: así las capitales que
            fallas vuelven más seguido y las que ya sabes, menos.
          </p>
        </>
      )}

      {completion === "failed" && (
        <p className={styles.saveError}>
          No se pudo guardar que terminaste la lección. Revisa que el backend esté corriendo.
        </p>
      )}

      <div className={styles.resultsActions}>
        {completion === "saving" ? (
          <button type="button" className={styles.primaryButton} disabled>
            Guardando…
          </button>
        ) : pathLesson?.nextKey ? (
          <Link
            href={`/camino/${lesson.continent.code}/${pathLesson.nextKey}`}
            className={styles.primaryButton}
          >
            Siguiente lección
          </Link>
        ) : pathLesson ? (
          <Link href={pathHref} className={styles.primaryButton}>
            Volver al camino
          </Link>
        ) : null}
        {(!pathLesson || !pathLesson.nextKey) && (
          <button
            type="button"
            className={pathLesson ? styles.secondaryButton : styles.primaryButton}
            disabled={loading}
            onClick={() => startTransition(() => router.refresh())}
          >
            {loading ? "Preparando…" : pathLesson ? "Repetir lección" : "Repasar otra vez"}
          </button>
        )}
        {(!pathLesson || pathLesson.nextKey) && (
          <Link href={pathHref} className={styles.secondaryButton}>
            Volver al camino
          </Link>
        )}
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
