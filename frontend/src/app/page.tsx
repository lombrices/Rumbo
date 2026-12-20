import Link from "next/link";
import { Suspense } from "react";
import { UserMenu } from "@/components/user-menu";
import { getContinents } from "@/lib/countries";
import styles from "./home.module.css";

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

/** Inicio: se juega de inmediato; iniciar sesión queda arriba a la derecha. */
export default function Home() {
  return (
    <main>
      <header className={styles.hero}>
        <div className={styles.topBar}>
          <span className={styles.brand}>Rumbo</span>
          <Suspense fallback={null}>
            <UserMenu />
          </Suspense>
        </div>
        <div className={styles.heroText}>
          <h1>Aprende las capitales del mundo jugando</h1>
          <p>Lecciones cortas de 10 preguntas. Elige un continente y empieza.</p>
        </div>
      </header>

      <section className={styles.content}>
        <div className={styles.panel}>
          <h2>¿Por dónde empiezas?</h2>
          <p className={styles.lead}>Puedes jugar los continentes en el orden que quieras.</p>
          <Suspense fallback={<p className={styles.status}>Cargando continentes…</p>}>
            <ContinentList />
          </Suspense>
        </div>
        <Link href="/paises" className={styles.footerLink}>
          Revisar la lista de países
        </Link>
      </section>
    </main>
  );
}
