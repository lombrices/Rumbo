"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiFetch, SESSION_COOKIE } from "@/lib/api";

/** Cierra la sesión en el backend y borra la cookie del navegador. */
export async function logout(): Promise<void> {
  await apiFetch<void>("/auth/logout", { method: "POST", session: true });
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/");
}
