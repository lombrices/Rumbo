import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { UserMenu } from "@/components/user-menu";
import { getContinents } from "@/lib/countries";
import styles from "./leccion.module.css";

export const metadata: Metadata = {
  title: "Elige un continente · Rumbo",
};

async function ContinentList() {
  const continents = await getContinents();
  return (
    <ul className={styles.continents}>
      {continents.map((continent) => (
        <li key={continent.code}>
          <Link href={`/leccion/${continent.code}`} className={styles.continent}>
            <span className={styles.continentName}>{continent.name}</span>
            <span className={styles.continentCount}>{continent.countryCount} países</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function ChooseContinentPage() {
  return (
    <main className={styles.page}>
      <header className={styles.pageHeader}>
        <div className={styles.topBar}>
          <Link href="/" className={styles.back}>
            ← Rumbo
          </Link>
          <Suspense fallback={null}>
            <UserMenu />
          </Suspense>
        </div>
        <h1>¿Por dónde empiezas?</h1>
        <p className={styles.lead}>
          Elige un continente y juega una lección de 10 preguntas sobre sus capitales.
        </p>
      </header>
      <Suspense fallback={<p className={styles.status}>Cargando continentes…</p>}>
        <ContinentList />
      </Suspense>
    </main>
  );
}
