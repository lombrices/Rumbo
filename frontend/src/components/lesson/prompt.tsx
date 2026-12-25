import { FitText } from "@/components/fit-text";
import styles from "./lesson.module.css";

interface PromptProps {
  /** El comienzo de la pregunta: "¿Cuál es la capital de". */
  lead: string;
  /** Lo que va en grande, con el signo de cierre: "Madagascar?". */
  name?: string;
  /** Bandera del país. Sin `name`, la bandera es la pregunta. */
  flagCode?: string;
}

/** La pregunta de una lección. */
export function Prompt({ lead, name, flagCode }: PromptProps) {
  return (
    <div className={styles.prompt}>
      <h1 className={styles.question}>
        {lead} {name && <FitText className={styles.name}>{name}</FitText>}
      </h1>
      {flagCode && (
        <span
          className={`fi fi-${flagCode} ${styles.flag} ${name ? "" : styles.flagSubject}`}
          {...(name
            ? { "aria-hidden": true }
            : { role: "img", "aria-label": "Bandera por reconocer" })}
        />
      )}
    </div>
  );
}
