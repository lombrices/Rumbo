import { MAX_LEVEL } from "@/lib/mastery";
import styles from "./mastery-level.module.css";

/** Nombre del nivel de dominio, para que los puntos se entiendan sin leyenda. */
function levelName(level: number): string {
  if (level === 0) return "Por aprender";
  if (level <= 2) return "Aprendiendo";
  if (level < MAX_LEVEL) return "Casi la sabes";
  return "Dominada";
}

/** Nivel de dominio con su nombre y puntos llenos de 0 a 5; el color acompaña al texto. */
export function MasteryLevel({ level }: { level: number }) {
  const tone =
    level === 0
      ? styles.levelNone
      : level <= 2
        ? styles.levelLow
        : level < MAX_LEVEL
          ? styles.levelMid
          : styles.levelHigh;
  return (
    <span className={`${styles.level} ${tone}`} title={`Dominio ${level} de ${MAX_LEVEL}`}>
      <span className={styles.levelName}>{levelName(level)}</span>
      <span className={styles.levelDots} aria-label={`${level} de ${MAX_LEVEL} puntos`} role="img">
        {Array.from({ length: MAX_LEVEL }, (_, i) => (
          <span key={i} className={`${styles.levelDot} ${i < level ? styles.levelDotOn : ""}`} />
        ))}
      </span>
    </span>
  );
}
