"use server";

import { apiFetch } from "@/lib/api";
import type { AnswerInput, AnswerResult, WriteAnswerInput, WriteResult } from "@/lib/lessons";

/** Guarda el primer intento de una pregunta y devuelve el nuevo dominio del país. */
export async function recordAnswer(input: AnswerInput): Promise<AnswerResult> {
  return apiFetch<AnswerResult>("/progress/answers", {
    method: "POST",
    body: input,
    session: true,
  });
}

/** Corrige una capital escrita y, con sesión, guarda el primer intento. */
export async function answerWrite(input: WriteAnswerInput): Promise<WriteResult> {
  return apiFetch<WriteResult>("/lessons/write/answers", {
    method: "POST",
    body: input,
    session: true,
  });
}
