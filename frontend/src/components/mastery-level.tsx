import { MAX_LEVEL } from "@/lib/mastery";
import styles from "./mastery-level.module.css";

/** Nombre del nivel de dominio, para que los puntos se entiendan sin leyenda. */
function levelName(level: number): string {
  if (level === 0) return "Por aprender";
  if (level <= 2) return "Aprendiendo";
  if (level < MAX_LEVEL) return "Casi la sabes";
  return "Dominada";
}

/** Nivel de dominio con su nombre y puntos llenos de 0 a 5; al dominarla quedan amarillos. */
export function MasteryLevel({ level }: { level: number }) {
  return (
    <span className={`${styles.level} ${level === MAX_LEVEL ? styles.mastered : ""}`}>
      {levelName(level)}
      <span className={styles.dots} aria-label={`${level} de ${MAX_LEVEL} puntos`} role="img">
        {Array.from({ length: MAX_LEVEL }, (_, i) => (
          <span key={i} className={`${styles.dot} ${i < level ? styles.dotOn : ""}`} />
        ))}
      </span>
    </span>
  );
}
