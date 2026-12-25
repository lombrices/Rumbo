import styles from "./progress-legend.module.css";

/** Qué significa cada color del globo en el avance del jugador. */
export function ProgressLegend({ showDue = false }: { showDue?: boolean }) {
  return (
    <ul className={styles.legend} aria-label="Colores del globo">
      <li className={styles.unknown}>Por conocer</li>
      <li className={styles.known}>Conocido</li>
      <li className={styles.mastered}>Dominado</li>
      {showDue && <li className={styles.due}>Toca repasar</li>}
    </ul>
  );
}
