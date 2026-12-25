import { useState } from "react";
import { recordAnswer } from "@/app/actions/progress";
import type { ChoiceQuestionType, Lesson, LessonQuestion } from "@/lib/lessons";

/** Respuesta a una pregunta. */
interface Response {
  correct: boolean;
  /** País elegido (ISO alpha-3), en los modos de elegir. */
  chosenId: string | null;
}

/** Primer intento de una pregunta: es lo que cuenta para el puntaje y el dominio. */
export interface Answer extends Response {
  question: LessonQuestion;
}

/** Una vuelta de la lección: la pregunta original o un reintento de una fallada. */
export interface Turn<Q extends LessonQuestion = LessonQuestion> {
  key: string;
  question: Q;
  retry: boolean;
}

/** Una pregunta en el avance de la lección. */
export interface Step {
  id: string;
  /** Cómo le fue la última vez; `null` si todavía no sale. */
  correct: boolean | null;
  isCurrent: boolean;
}

interface LessonRunOptions<Q extends LessonQuestion> {
  lesson: Lesson<Q>;
  /** El jugador tiene sesión: cada primer intento se guarda en su progreso. */
  saveProgress: boolean;
  /** Cambia una pregunta fallada antes de volver a hacerla. */
  prepareRetry?: (question: Q) => Q;
}

export type LessonRun<Q extends LessonQuestion = LessonQuestion> = ReturnType<
  typeof useLessonRun<Q>
>;

/**
 * El recorrido de una lección, igual para todos los modos: responder, continuar,
 * repetir al final lo fallado y llevar la cuenta de los primeros intentos.
 */
export function useLessonRun<Q extends LessonQuestion>({
  lesson,
  saveProgress,
  prepareRetry = (question) => question,
}: LessonRunOptions<Q>) {
  const [queue, setQueue] = useState<Turn<Q>[]>(() =>
    lesson.questions.map((question) => ({ key: question.id, question, retry: false })),
  );
  const [position, setPosition] = useState(0);
  const [response, setResponse] = useState<Response | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  // Cómo le fue la última vez a cada pregunta que ya salió.
  const [lastResults, setLastResults] = useState<Record<string, boolean>>({});
  const [levels, setLevels] = useState<Record<string, number>>({});
  const [saveFailed, setSaveFailed] = useState(false);

  const turn = position < queue.length ? queue[position] : null;
  const answered = response !== null;
  const correct = response?.correct ?? false;

  const steps: Step[] = lesson.questions.map(({ id }) => ({
    id,
    correct: lastResults[id] ?? null,
    isCurrent: id === turn?.question.id,
  }));

  function respond(next: Response) {
    if (!turn || answered) return;
    const { question, retry } = turn;
    setResponse(next);
    setLastResults((prev) => ({ ...prev, [question.id]: next.correct }));
    if (!retry) setAnswers((prev) => [...prev, { question, ...next }]);
  }

  function saveLevel(isoAlpha3: string, level: number) {
    setLevels((prev) => ({ ...prev, [isoAlpha3]: level }));
  }

  /** Responde eligiendo un país (Trivia, Mapa y Banderas) y guarda el primer intento. */
  function choose(id: string, questionType: ChoiceQuestionType) {
    if (!turn || answered) return;
    const { isoAlpha3 } = turn.question.country;
    respond({ correct: id === isoAlpha3, chosenId: id });
    if (turn.retry || !saveProgress) return;
    recordAnswer({ lessonId: lesson.id, isoAlpha3, questionType, chosenOptionId: id })
      .then((result) => saveLevel(result.isoAlpha3, result.level))
      .catch(() => setSaveFailed(true));
  }

  /** Responde con lo que el servidor ya corrigió y guardó (Escribir). */
  function applyResult(result: { correct: boolean; level: number | null }) {
    if (!turn || answered) return;
    respond({ correct: result.correct, chosenId: null });
    if (turn.retry || !saveProgress) return;
    if (result.level === null) setSaveFailed(true);
    else saveLevel(turn.question.country.isoAlpha3, result.level);
  }

  function next() {
    if (!turn || !answered) return;
    if (!correct) {
      // Lo fallado vuelve al final de la lección.
      setQueue((prev) => [
        ...prev,
        {
          key: `${turn.question.id}-${prev.length}`,
          question: prepareRetry(turn.question),
          retry: true,
        },
      ]);
    }
    setPosition((p) => p + 1);
    setResponse(null);
  }

  return {
    turn,
    steps,
    chosenId: response?.chosenId ?? null,
    answered,
    correct,
    choose,
    applyResult,
    next,
    isLast: position === queue.length - 1 && (!answered || correct),
    /** Lo que muestra la pantalla de resultado. */
    summary: { answers, levels, saveFailed },
  };
}
