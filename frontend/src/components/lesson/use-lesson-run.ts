import { useState } from "react";
import { recordAnswer } from "@/app/actions/progress";
import type { Lesson, LessonQuestion } from "@/lib/lessons";

/** Primer intento de una pregunta: es lo que cuenta para el puntaje y el dominio. */
export interface Answer {
  question: LessonQuestion;
  correct: boolean;
}

/** Una vuelta de la lección: la pregunta original o un reintento de una fallada. */
export interface Turn<Q extends LessonQuestion = LessonQuestion> {
  key: string;
  question: Q;
  retry: boolean;
}

interface LessonRunOptions<Q extends LessonQuestion> {
  lesson: Lesson<Q>;
  /** El jugador tiene sesión: cada primer intento se guarda en su progreso. */
  saveProgress: boolean;
  /** Cambia una pregunta fallada antes de volver a hacerla. */
  prepareRetry?: (question: Q) => Q;
}

/**
 * El recorrido de una lección, igual para Trivia y Mapa: responder, continuar,
 * repetir al final lo fallado y guardar cada primer intento.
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
  // País elegido (ISO alpha-3) en la pregunta actual.
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  // Preguntas ya acertadas (a la primera o en un reintento).
  const [cleared, setCleared] = useState(0);
  const [levels, setLevels] = useState<Record<string, number>>({});
  const [saveFailed, setSaveFailed] = useState(false);

  const turn = position < queue.length ? queue[position] : null;
  const answered = chosenId !== null;
  const correct = answered && chosenId === turn?.question.country.isoAlpha3;

  function choose(id: string) {
    if (!turn || answered) return;
    const { question, retry } = turn;
    setChosenId(id);
    if (retry) return;

    const { isoAlpha3 } = question.country;
    setAnswers((prev) => [...prev, { question, correct: id === isoAlpha3 }]);
    if (saveProgress) {
      recordAnswer({
        lessonId: lesson.id,
        isoAlpha3,
        questionType: question.type,
        chosenOptionId: id,
      })
        .then((result) => setLevels((prev) => ({ ...prev, [result.isoAlpha3]: result.level })))
        .catch(() => setSaveFailed(true));
    }
  }

  function next() {
    if (!turn || !answered) return;
    if (correct) {
      setCleared((n) => n + 1);
    } else {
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
    setChosenId(null);
  }

  return {
    turn,
    chosenId,
    answered,
    correct,
    choose,
    next,
    done: cleared + (correct ? 1 : 0),
    total: lesson.questions.length,
    isLast: position === queue.length - 1 && (!answered || correct),
    /** Lo que muestra la pantalla de resultado. */
    summary: { answers, levels, saveFailed },
  };
}
