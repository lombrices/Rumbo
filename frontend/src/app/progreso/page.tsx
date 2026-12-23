import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getWorldMap } from "@/lib/map";
import { type MasteryTopic, PROGRESS_HREF } from "@/lib/mastery";
import { getProgress } from "@/lib/progress";
import { ProgressMap } from "./progress-map";
import styles from "./progreso.module.css";

export const metadata: Metadata = {
  title: "Tu mapa del mundo · Rumbo",
};

type SearchParams = PageProps<"/progreso">["searchParams"];

const TOPICS: { id: MasteryTopic; name: string }[] = [
  { id: "capital", name: "Capitales" },
  { id: "flag", name: "Banderas" },
];

async function Progress({ searchParams }: { searchParams: SearchParams }) {
  const topic: MasteryTopic = (await searchParams).ver === "banderas" ? "flag" : "capital";
  const progress = await getProgress(topic);
  if (!progress) return <LoginInvite />;

  const { map, countries } = await getWorldMap();
  return (
    <>
      <nav className={styles.topics} aria-label="Qué progreso ver">
        {TOPICS.map(({ id, name }) => (
          <Link
            key={id}
            href={PROGRESS_HREF[id]}
            aria-current={id === topic ? "page" : undefined}
            scroll={false}
          >
            {name}
          </Link>
        ))}
      </nav>
      <ProgressMap
        topic={topic}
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
    </>
  );
}

/** El mapa se llena con el progreso guardado, que solo existe con una cuenta. */
function LoginInvite() {
  return (
    <section className={styles.invite}>
      <h2>Inicia sesión para ver tu mapa</h2>
      <p>
        Cada país se colorea según lo que aprendes de sus capitales y banderas. Para eso
        necesitamos guardar tu avance.
      </p>
      <Link href="/entrar" className={styles.inviteButton}>
        Iniciar sesión
      </Link>
    </section>
  );
}

export default function ProgressPage({ searchParams }: PageProps<"/progreso">) {
  return (
    <main className={styles.main}>
      <Link href="/" className={styles.back}>
        ← Volver al juego
      </Link>
      <h1>Tu mapa del mundo</h1>
      <Suspense fallback={<p className={styles.status}>Preparando tu mapa…</p>}>
        <Progress searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
