import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import buttons from "@/components/button.module.css";
import { Globe } from "@/components/globe/globe";
import { GoogleIcon } from "@/components/google-icon";
import { getCurrentUser, googleLoginUrl } from "@/lib/auth";
import { CONTINENT_FRAMES } from "@/lib/globe/frames";
import styles from "./entrar.module.css";

export const metadata: Metadata = {
  title: "Iniciar sesión · Rumbo",
};

export default function LoginPage({ searchParams }: PageProps<"/entrar">) {
  return (
    <main className={styles.screen}>
      <BackLink className={styles.back} />
      <Globe
        label="Globo terráqueo."
        countries={[]}
        countryTone="known"
        landTone="known"
        target={{ frame: { ...CONTINENT_FRAMES.america, radius: 90 } }}
        targetKey="entrar"
        inPage
      />
      <section className={styles.panel}>
        <h1>Guarda tu avance</h1>
        <Suspense fallback={<div className={styles.waiting} aria-busy="true" />}>
          <Start searchParams={searchParams} />
        </Suspense>
        <Link href="/privacidad" className={styles.privacy}>
          Política de privacidad
        </Link>
      </section>
    </main>
  );
}

/** Entrar con Google o seguir como invitado, sabiendo que así no se guarda el avance. */
async function Start({ searchParams }: { searchParams: PageProps<"/entrar">["searchParams"] }) {
  const [user, { login }] = await Promise.all([getCurrentUser(), searchParams]);

  // Con sesión no hay nada que elegir aquí: de vuelta al juego.
  if (user) redirect("/");

  return (
    <>
      {login === "error" && (
        <p className={styles.error} role="alert">
          No se pudo entrar con Google. Inténtalo otra vez.
        </p>
      )}
      <a href={googleLoginUrl()} className={`${buttons.primary} ${styles.google}`}>
        <GoogleIcon />
        Entrar con Google
      </a>
      <p>Así sigues donde quedaste, desde el celular o el computador.</p>
      <Link href="/" className={`${buttons.secondary} ${styles.guest}`}>
        Jugar como invitado
      </Link>
      <p>Tu avance no se guarda: cada vez que vuelvas empezarás desde cero.</p>
    </>
  );
}
