import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getWorldMap } from "@/lib/map";
import { getProgress } from "@/lib/progress";
import { ProgressMap } from "./progress-map";
import styles from "./progreso.module.css";

export const metadata: Metadata = {
  title: "Tu mapa del mundo · Rumbo",
};

async function Progress() {
  const progress = await getProgress();
  if (!progress) return <LoginInvite />;

  const { map, countries } = await getWorldMap();
  return (
    <ProgressMap
      map={map}
      countries={countries.map((c) => ({
        isoAlpha3: c.isoAlpha3,
        name: c.name,
        flagCode: c.flagCode,
        capital: (c.capitals.find((k) => k.isPrimary) ?? c.capitals[0]).name,
        continent: c.continent,
      }))}
      progress={progress}
    />
  );
}

/** El mapa se llena con el progreso guardado, que solo existe con una cuenta. */
function LoginInvite() {
  return (
    <section className={styles.invite}>
      <h2>Inicia sesión para ver tu mapa</h2>
      <p>
        Cada país se colorea según lo que aprendes en Trivia y en Mapa. Para eso necesitamos guardar
        tu avance.
      </p>
      <Link href="/entrar" className={styles.inviteButton}>
        Iniciar sesión
      </Link>
    </section>
  );
}

export default function ProgressPage() {
  return (
    <main className={styles.main}>
      <Link href="/" className={styles.back}>
        ← Volver al juego
      </Link>
      <h1>Tu mapa del mundo</h1>
      <Suspense fallback={<p className={styles.status}>Preparando tu mapa…</p>}>
        <Progress />
      </Suspense>
    </main>
  );
}
