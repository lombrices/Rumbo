import Link from "next/link";
import styles from "./lesson.module.css";
import type { LessonRun, Step, Turn } from "./use-lesson-run";

/** Salir, y un punto por pregunta con el avance de la lección. */
export function LessonHeader({ run, homeHref }: { run: LessonRun; homeHref: string }) {
  return (
    <header className={styles.header}>
      <Link href={homeHref} className={styles.exit} aria-label="Salir de la lección">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 4L20 20M20 4L4 20" />
        </svg>
      </Link>
      {run.turn && <TurnTag turn={run.turn} />}
      <div
        className={styles.steps}
        role="progressbar"
        aria-label="Avance de la lección"
        aria-valuemin={0}
        aria-valuemax={run.steps.length}
        aria-valuenow={run.steps.filter((step) => step.correct).length}
      >
        {run.steps.map((step) => (
          <span key={step.id} className={stepClass(step)} />
        ))}
      </div>
    </header>
  );
}

function stepClass({ correct, isCurrent }: Step): string {
  const result = correct === null ? "" : correct ? styles.stepRight : styles.stepMissed;
  return `${styles.step} ${result} ${isCurrent ? styles.stepCurrent : ""}`;
}

/** "Otra vez" en un reintento o "Repaso" si el jugador ya vio el país. */
function TurnTag({ turn }: { turn: Turn }) {
  if (turn.retry) return <span className={styles.tag}>Otra vez</span>;
  if (turn.question.isReview) return <span className={styles.tag}>Repaso</span>;
  return null;
}
