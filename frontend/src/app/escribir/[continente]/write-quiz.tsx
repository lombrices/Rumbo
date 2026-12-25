"use client";

import { type FormEvent, useEffect, useId, useState, useTransition } from "react";
import { answerWrite } from "@/app/actions/progress";
import { countryGlobe } from "@/components/lesson/country-globe";
import { CapitalFact, FeedbackBar } from "@/components/lesson/feedback-bar";
import { LessonScreen } from "@/components/lesson/lesson-screen";
import { Prompt } from "@/components/lesson/prompt";
import { useLessonRun } from "@/components/lesson/use-lesson-run";
import type { AtlasCountry } from "@/lib/atlas";
import type { WriteLesson, WriteQuestion, WriteResult } from "@/lib/lessons";
import styles from "./escribir.module.css";

interface WriteQuizProps {
  lesson: WriteLesson;
  countries: AtlasCountry[];
  /** El jugador tiene sesión: cada primer intento se guarda en su progreso. */
  saveProgress: boolean;
}

/** "¿Cuál es la capital de Hungría?": se escribe, sin opciones. */
export function WriteQuiz({ lesson, countries, saveProgress }: WriteQuizProps) {
  const run = useLessonRun({ lesson, saveProgress });
  const [result, setResult] = useState<WriteResult | null>(null);
  const { turn } = run;
  const { code } = lesson.continent;
  useKeyboardSpace();

  function next() {
    run.next();
    setResult(null);
  }

  return (
    <LessonScreen
      lesson={lesson}
      run={run}
      countries={countries}
      saveProgress={saveProgress}
      homeHref={`/?modo=escribir&continente=${code}`}
      question={
        turn && {
          prompt: (
            <>
              <Prompt
                lead="¿Cuál es la capital de"
                name={`${turn.question.country.name}?`}
                flagCode={turn.question.country.flagCode}
              />
              <WriteAnswer
                key={turn.key}
                lessonId={lesson.id}
                question={turn.question}
                result={result}
                onResult={(checked) => {
                  setResult(checked);
                  run.applyResult(checked);
                }}
              />
            </>
          ),
          globe: countryGlobe(run, code, true),
          panel: (
            <FeedbackBar
              action={!result ? null : run.isLast ? "Ver resultado" : "Continuar"}
              onAction={next}
            >
              {result && <Verdict question={turn.question} result={result} />}
            </FeedbackBar>
          ),
        }
      }
    />
  );
}

interface WriteAnswerProps {
  lessonId: string;
  question: WriteQuestion;
  result: WriteResult | null;
  onResult: (result: WriteResult) => void;
}

/** Campo para escribir la capital. La corrección, con su tolerancia, la hace el servidor. */
function WriteAnswer({ lessonId, question, result, onResult }: WriteAnswerProps) {
  const [typed, setTyped] = useState("");
  const [failed, setFailed] = useState(false);
  const [checking, startChecking] = useTransition();
  const inputId = useId();
  const canSubmit = !checking && result === null;

  function submit(typedAnswer: string) {
    if (!canSubmit) return;
    setFailed(false);
    startChecking(async () => {
      try {
        const { isoAlpha3 } = question.country;
        onResult(await answerWrite({ lessonId, isoAlpha3, typedAnswer }));
      } catch {
        setFailed(true);
      }
    });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (typed.trim() !== "") submit(typed);
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label htmlFor={inputId} className={styles.label}>
        Escribe la capital
      </label>
      <input
        id={inputId}
        className={`${styles.input} ${result ? styles[result.verdict] : ""}`}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        placeholder={result ? "Sin respuesta" : "Escribe la capital"}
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
            className={styles.giveUp}
            disabled={checking}
            onClick={() => submit("")}
          >
            No lo sé
          </button>
          <button
            type="submit"
            className={styles.check}
            disabled={checking || typed.trim() === ""}
          >
            {checking ? "Revisando…" : "Comprobar"}
          </button>
        </div>
      )}
      {failed && (
        <p className={styles.error} role="alert">
          No se pudo revisar tu respuesta. Comprueba tu conexión e inténtalo otra vez.
        </p>
      )}
    </form>
  );
}

function Verdict({ question, result }: { question: WriteQuestion; result: WriteResult }) {
  if (result.verdict === "almost") {
    return (
      <>
        <strong>¡Casi! Cuenta como acierto</strong>
        <p>
          Se escribe <b>{result.matchedCapital}</b>.
        </p>
      </>
    );
  }
  if (result.verdict === "correct") {
    return (
      <>
        <strong>¡Correcto!</strong>
        {/* Con tildes y mayúsculas, por si se escribió sin ellas. */}
        <p>{result.matchedCapital}</p>
      </>
    );
  }
  return <CapitalFact question={question} />;
}

/** Achica la pantalla a lo que deja libre el teclado del teléfono, para que el globo no quede detrás. */
function useKeyboardSpace() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const { style } = document.documentElement;
    const fit = () =>
      style.setProperty("--visible-height", `${viewport.height * viewport.scale}px`);
    fit();
    viewport.addEventListener("resize", fit);
    return () => {
      viewport.removeEventListener("resize", fit);
      style.removeProperty("--visible-height");
    };
  }, []);
}
