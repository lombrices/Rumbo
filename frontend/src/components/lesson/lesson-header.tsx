import Link from "next/link";
import styles from "./lesson.module.css";
import type { Turn } from "./use-lesson-run";

interface LessonHeaderProps {
  done: number;
  total: number;
  homeHref: string;
}

/** Salir y avance de la lección. */
export function LessonHeader({ done, total, homeHref }: LessonHeaderProps) {
  return (
    <header className={styles.quizHeader}>
      <Link href={homeHref} className={styles.close} aria-label="Salir de la lección">
        ✕
      </Link>
      <div
        className={styles.progress}
        role="progressbar"
        aria-label="Avance de la lección"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
      >
        <div className={styles.progressFill} style={{ width: `${(done / total) * 100}%` }} />
      </div>
      <span className={styles.counter}>
        {done}/{total}
      </span>
    </header>
  );
}

/** "Otra vez" en un reintento o "Repaso" si el jugador ya vio el país. */
export function TurnTag({ turn }: { turn: Turn }) {
  if (turn.retry) return <span className={`${styles.tag} ${styles.tagRetry}`}>Otra vez</span>;
  if (turn.question.isReview) {
    return <span className={`${styles.tag} ${styles.tagReview}`}>Repaso</span>;
  }
  return null;
}
