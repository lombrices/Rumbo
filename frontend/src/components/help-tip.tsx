"use client";

import { type ReactNode, useId, useState } from "react";
import styles from "./help-tip.module.css";

/** Signo de interrogación con una explicación: aparece al pasar el mouse, con el foco o al tocarlo. */
export function HelpTip({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span
      className={`${styles.helpTip} ${open ? styles.helpTipOpen : ""}`}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className={styles.helpButton}
        aria-label={label}
        aria-describedby={id}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      >
        ?
      </button>
      <span role="tooltip" id={id} className={styles.helpBubble}>
        {children}
      </span>
    </span>
  );
}
