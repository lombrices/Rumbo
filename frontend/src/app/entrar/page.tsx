import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { GoogleIcon } from "@/components/google-icon";
import { getCurrentUser, googleLoginUrl } from "@/lib/auth";
import styles from "./entrar.module.css";

export const metadata: Metadata = {
  title: "Iniciar sesión · Rumbo",
};

export default function LoginPage({ searchParams }: PageProps<"/entrar">) {
  return (
    <main className={styles.main}>
      <h1 className={styles.title}>Rumbo</h1>
      <p className={styles.subtitle}>Aprende las capitales del mundo jugando.</p>
      <Suspense fallback={<div className={styles.card} aria-busy />}>
        <Start searchParams={searchParams} />
      </Suspense>
      <Link href="/" className={styles.link}>
        ← Volver al juego
      </Link>
      <Link href="/privacidad" className={styles.link}>
        Política de privacidad
      </Link>
    </main>
  );
}

/** Entrar con Google o seguir como invitado, sabiendo que así no se guarda el avance. */
async function Start({ searchParams }: { searchParams: PageProps<"/entrar">["searchParams"] }) {
  const [user, { login }] = await Promise.all([getCurrentUser(), searchParams]);

  // Con sesión no hay nada que elegir aquí: de vuelta al juego.
  if (user) redirect("/");

  return (
    <div className={styles.card}>
      {login === "error" && (
        <p className={styles.error} role="alert">
          No se pudo entrar con Google. Inténtalo otra vez.
        </p>
      )}
      <a href={googleLoginUrl()} className={styles.google}>
        <GoogleIcon />
        Entrar con Google
      </a>
      <p className={styles.cardText}>
        Guardamos tu avance para que sigas donde quedaste, desde el celular o el computador.
      </p>

      <div className={styles.divider}>
        <span>o</span>
      </div>

      <Link href="/" className={styles.secondary}>
        Jugar como invitado
      </Link>
      <p className={styles.warning}>
        Puedes jugar sin cuenta, pero tu avance no se guarda: cada vez que vuelvas empezarás
        desde cero.
      </p>
    </div>
  );
}
