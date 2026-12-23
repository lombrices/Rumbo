import type { LessonQuestion } from "@/lib/lessons";
import styles from "./lesson.module.css";

/** "¿Cuál es la capital de <país>?", con su bandera. */
export function CountryPrompt({ country }: { country: LessonQuestion["country"] }) {
  return (
    <>
      <span
        className={`fi fi-${country.flagCode} ${styles.promptFlag}`}
        role="img"
        aria-label={`Bandera de ${country.name}`}
      />
      <p className={styles.promptLabel}>¿Cuál es la capital de</p>
      <h1 className={styles.promptSubject}>{country.name}?</h1>
    </>
  );
}
