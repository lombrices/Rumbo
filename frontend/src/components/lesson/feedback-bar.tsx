import type { ReactNode } from "react";
import styles from "./lesson.module.css";

/** "almost" es un acierto con un error de tipeo. */
export type FeedbackTone = "correct" | "almost" | "wrong";

const TONE_CLASS: Record<FeedbackTone, string> = {
  correct: styles.feedbackCorrect,
  almost: styles.feedbackAlmost,
  wrong: styles.feedbackWrong,
};

interface FeedbackBarProps {
  /** Color según la respuesta; `null` antes de responder. */
  tone: FeedbackTone | null;
  action: string;
  onAction: () => void;
  disabled: boolean;
  /** Mensaje para el jugador. */
  children: ReactNode;
}

/** Resultado de la respuesta y el botón para seguir. */
export function FeedbackBar({ tone, action, onAction, disabled, children }: FeedbackBarProps) {
  return (
    <footer className={`${styles.feedback} ${tone ? TONE_CLASS[tone] : ""}`}>
      <div aria-live="polite" className={styles.feedbackText}>
        {children}
      </div>
      <button
        type="button"
        className={styles.primaryButton}
        onClick={onAction}
        disabled={disabled}
        // Enter continúa: el botón recibe el foco al habilitarse.
        ref={(el) => {
          if (el && !disabled) el.focus({ preventScroll: true });
        }}
      >
        {action}
      </button>
    </footer>
  );
}
