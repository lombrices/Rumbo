import type { Metadata } from "next";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { GlobePlaceholder } from "@/components/globe/globe-placeholder";
import { getAtlas } from "@/lib/atlas";
import { getContinents } from "@/lib/countries";
import { getProgress } from "@/lib/progress";
import styles from "./progreso.module.css";
import { World } from "./world";

export const metadata: Metadata = {
  title: "Mi mundo · Rumbo",
};

async function MyWorld() {
  // Antes que los países: así Next.js no los pide al compilar (ver getAtlas).
  const [capitals, flags] = await Promise.all([getProgress("capital"), getProgress("flag")]);
  const [countries, continents] = await Promise.all([getAtlas(), getContinents()]);
  return (
    <World
      countries={countries}
      continents={continents}
      progress={capitals && flags ? { capital: capitals, flag: flags } : null}
    />
  );
}

/** Mi mundo: cada país pintado según lo que el jugador sabe de él. */
export default function ProgressPage() {
  return (
    <main className={styles.screen}>
      <BackLink className={styles.back} />
      <Suspense fallback={<Waiting />}>
        <MyWorld />
      </Suspense>
    </main>
  );
}

function Waiting() {
  return (
    <>
      <div className={styles.globe}>
        <GlobePlaceholder />
      </div>
      <p className={styles.waiting} role="status">
        Preparando tu mundo…
      </p>
    </>
  );
}
