import type { ReactNode } from "react";
import styles from "./lesson.module.css";

interface FeedbackBarProps {
  /** Color según la respuesta; `null` antes de responder. */
  tone: "correct" | "wrong" | null;
  action: string;
  onAction: () => void;
  disabled: boolean;
  /** Mensaje para el jugador. */
  children: ReactNode;
}

/** Resultado de la respuesta y el botón para seguir. */
export function FeedbackBar({ tone, action, onAction, disabled, children }: FeedbackBarProps) {
  const toneClass =
    tone === "correct" ? styles.feedbackCorrect : tone === "wrong" ? styles.feedbackWrong : "";
  return (
    <footer className={`${styles.feedback} ${toneClass}`}>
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
