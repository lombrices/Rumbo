import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { GoogleIcon } from "@/components/google-icon";
import { getCurrentUser, googleLoginUrl } from "@/lib/auth";
import styles from "./home.module.css";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className={styles.main}>
      <h1 className={styles.title}>Rumbo</h1>
      <p className={styles.subtitle}>Aprende las capitales del mundo jugando.</p>
      <Suspense fallback={<div className={styles.card} aria-busy />}>
        <Start searchParams={searchParams} />
      </Suspense>
      <Link href="/paises" className={styles.link}>
        Revisar la lista de países
      </Link>
    </main>
  );
}

/** Con sesión: seguir jugando. Sin sesión: entrar con Google o jugar como invitado. */
async function Start({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const [user, { login }] = await Promise.all([getCurrentUser(), searchParams]);

  if (user) {
    return (
      <div className={styles.card}>
        <p className={styles.greeting}>¡Hola, {user.displayName}!</p>
        <p className={styles.cardText}>Tu progreso se guarda en tu cuenta.</p>
        <Link href="/leccion" className={styles.primary}>
          Jugar una lección
        </Link>
        <form action={logout}>
          <button type="submit" className={styles.textButton}>
            Salir de {user.email}
          </button>
        </form>
      </div>
    );
  }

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
        Guarda tu progreso para siempre y sigue desde cualquier dispositivo: lo que falles
        volverá más seguido y lo que sepas, menos.
      </p>

      <div className={styles.divider}>
        <span>o</span>
      </div>

      <Link href="/leccion" className={styles.secondary}>
        Jugar como invitado
      </Link>
      <p className={styles.warning}>
        <strong>Como invitado no se guarda tu progreso.</strong> Puedes jugar todas las lecciones,
        pero al salir se pierde lo que aprendiste y las lecciones no se adaptan a ti.
      </p>
    </div>
  );
}
