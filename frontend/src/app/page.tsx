import Link from "next/link";
import styles from "./home.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      <h1 className={styles.title}>Rumbo</h1>
      <p className={styles.subtitle}>Aprende las capitales del mundo jugando.</p>
      <Link href="/leccion" className={styles.button}>
        Jugar una lección
      </Link>
      <Link href="/paises" className={styles.link}>
        Revisar la lista de países
      </Link>
    </main>
  );
}
