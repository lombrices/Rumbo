"use client";

import { type FormEvent, useId, useState, useTransition } from "react";
import { answerWrite } from "@/app/actions/progress";
import { CountryPrompt } from "@/components/lesson/country-prompt";
import { FeedbackBar } from "@/components/lesson/feedback-bar";
import lessonStyles from "@/components/lesson/lesson.module.css";
import { LessonHeader, TurnTag } from "@/components/lesson/lesson-header";
import { Results } from "@/components/lesson/results";
import { useLessonRun } from "@/components/lesson/use-lesson-run";
import type { WriteLesson, WriteQuestion, WriteResult } from "@/lib/lessons";
import styles from "./escribir.module.css";

interface WriteQuizProps {
  lesson: WriteLesson;
  /** El jugador tiene sesión: cada primer intento se guarda en su progreso. */
  saveProgress: boolean;
}

const HOME = "/?modo=escribir";

export function WriteQuiz({ lesson, saveProgress }: WriteQuizProps) {
  const run = useLessonRun({ lesson, saveProgress });
  const { turn } = run;

  if (!turn) {
    return (
      <Results lesson={lesson} saveProgress={saveProgress} homeHref={HOME} {...run.summary} />
    );
  }

  return (
    <div className={lessonStyles.quiz}>
      <LessonHeader done={run.done} total={run.total} homeHref={HOME} />

      <section className={lessonStyles.prompt}>
        <TurnTag turn={turn} />
        <CountryPrompt country={turn.question.country} />
      </section>

      <WriteAnswer
        key={turn.key}
        lessonId={lesson.id}
        question={turn.question}
        action={run.isLast ? "Ver resultado" : "Continuar"}
        onResult={run.applyResult}
        onNext={run.next}
      />
    </div>
  );
}

interface WriteAnswerProps {
  lessonId: string;
  question: WriteQuestion;
  /** Texto del botón para seguir. */
  action: string;
  onResult: (result: WriteResult) => void;
  onNext: () => void;
}

/** Campo para escribir la capital. La corrección, con su tolerancia, la hace el servidor. */
function WriteAnswer({ lessonId, question, action, onResult, onNext }: WriteAnswerProps) {
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<WriteResult | null>(null);
  const [failed, setFailed] = useState(false);
  const [checking, startChecking] = useTransition();
  const inputId = useId();
  const canSubmit = !checking && result === null;

  function submit(typedAnswer: string) {
    if (!canSubmit) return;
    setFailed(false);
    startChecking(async () => {
      try {
        const checked = await answerWrite({
          lessonId,
          isoAlpha3: question.country.isoAlpha3,
          typedAnswer,
        });
        setResult(checked);
        onResult(checked);
      } catch {
        setFailed(true);
      }
    });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (typed.trim() !== "") submit(typed);
  }

  const inputState = result
    ? `${styles[result.verdict]} ${result.correct ? "" : lessonStyles.shake}`
    : "";

  return (
    <>
      <form className={styles.form} onSubmit={handleSubmit}>
        <label htmlFor={inputId} className={styles.label}>
          Escribe la capital
        </label>
        <input
          id={inputId}
          className={`${styles.input} ${inputState}`}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
          enterKeyHint="send"
          maxLength={100}
          readOnly={!canSubmit}
          autoFocus
        />
        {!result && (
          <div className={styles.actions}>
            <button
              type="button"
              className={lessonStyles.secondaryButton}
              disabled={checking}
              onClick={() => submit("")}
            >
              No lo sé
            </button>
            <button
              type="submit"
              className={lessonStyles.primaryButton}
              disabled={checking || typed.trim() === ""}
            >
              {checking ? "Revisando…" : "Comprobar"}
            </button>
          </div>
        )}
        {failed && (
          <p className={lessonStyles.saveError} role="alert">
            No se pudo revisar tu respuesta. Comprueba tu conexión e inténtalo otra vez.
          </p>
        )}
      </form>

      {result && (
        <div className={styles.feedback}>
          <FeedbackBar tone={result.verdict} action={action} onAction={onNext} disabled={false}>
            <Message question={question} result={result} />
          </FeedbackBar>
        </div>
      )}
    </>
  );
}

function Message({ question, result }: { question: WriteQuestion; result: WriteResult }) {
  if (result.verdict === "almost") {
    return (
      <>
        <strong>¡Casi! Cuenta como acierto.</strong>
        <span>Se escribe {result.matchedCapital}.</span>
      </>
    );
  }
  if (result.verdict === "correct") {
    return (
      <>
        <strong>¡Correcto!</strong>
        {/* Con tildes y mayúsculas, por si se escribió sin ellas. */}
        <span>{result.matchedCapital}</span>
      </>
    );
  }
  return (
    <>
      <strong>Respuesta correcta:</strong>
      <span>
        {question.capital} es la capital de {question.country.name}.
      </span>
    </>
  );
}
