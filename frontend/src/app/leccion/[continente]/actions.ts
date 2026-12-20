"use server";

import { apiFetch } from "@/lib/api";
import type { AnswerInput, AnswerResult } from "@/lib/lessons";

/** Guarda el primer intento de una pregunta y devuelve el nuevo dominio del país. */
export async function recordAnswer(input: AnswerInput): Promise<AnswerResult> {
  return apiFetch<AnswerResult>("/progress/answers", {
    method: "POST",
    body: input,
    session: true,
  });
}
