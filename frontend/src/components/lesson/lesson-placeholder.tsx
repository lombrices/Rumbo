import { GlobePlaceholder } from "@/components/globe/globe-placeholder";
import styles from "./lesson.module.css";

/** La pantalla de una lección mientras se prepara. */
export function LessonPlaceholder() {
  return (
    <div className={styles.screen} aria-busy="true">
      <p className={styles.brand}>Rumbo</p>
      <div className={`${styles.top} ${styles.waiting}`}>
        <p role="status">Preparando la lección…</p>
      </div>
      <GlobePlaceholder />
      <div className={styles.panel} />
    </div>
  );
}
