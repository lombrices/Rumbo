"use server";

import { apiFetch } from "@/lib/api";
import type { AnswerInput, AnswerResult } from "@/lib/lessons";

/**
 * Corrige el primer intento de una pregunta. Con sesión, el backend además lo
 * guarda y devuelve el nuevo dominio del país.
 */
export async function submitAnswer(input: AnswerInput): Promise<AnswerResult> {
  return apiFetch<AnswerResult>("/lessons/answers", {
    method: "POST",
    body: input,
    session: true,
  });
}

/** Marca como terminada una lección del camino (solo con sesión). */
export async function completeLesson(lessonKey: string): Promise<void> {
  await apiFetch<void>("/lessons/completions", {
    method: "POST",
    body: { lessonKey },
    session: true,
  });
}
