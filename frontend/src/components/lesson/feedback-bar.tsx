import { type ReactNode, useEffect, useRef } from "react";
import buttons from "@/components/button.module.css";
import type { LessonQuestion } from "@/lib/lessons";
import styles from "./lesson.module.css";

interface FeedbackBarProps {
  /** Texto del botón para seguir; `null` mientras se responde de otra forma. */
  action: string | null;
  onAction: () => void;
  disabled?: boolean;
  /** Mensaje para el jugador. */
  children: ReactNode;
}

/** Lo que se le dice al jugador y el botón para seguir. */
export function FeedbackBar({ action, onAction, disabled = false, children }: FeedbackBarProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Enter continúa: el botón recibe el foco al aparecer o al habilitarse.
  useEffect(() => {
    if (action && !disabled) buttonRef.current?.focus({ preventScroll: true });
  }, [action, disabled]);

  return (
    <>
      <div aria-live="polite" className={styles.message}>
        {children}
      </div>
      {action && (
        <button
          // Uno nuevo por paso: así un toque doble no se salta la respuesta.
          key={action}
          ref={buttonRef}
          type="button"
          className={`${buttons.primary} ${styles.action}`}
          onClick={onAction}
          disabled={disabled}
        >
          {action}
        </button>
      )}
    </>
  );
}

/** "Budapest es la capital de Hungría." */
export function CapitalFact({ question }: { question: LessonQuestion }) {
  return (
    <p>
      <b>{question.capital}</b> es la capital de <b>{question.country.name}</b>.
    </p>
  );
}
