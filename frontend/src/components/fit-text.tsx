import type { CSSProperties } from "react";
import styles from "./fit-text.module.css";

interface FitTextProps {
  children: string;
  className?: string;
  /** Otros textos que deben quedar del mismo tamaño que este. */
  like?: string[];
}

/**
 * Texto que se achica para caber en una línea, entre `--fit-max` y `--fit-min`.
 * Si con el mínimo no alcanza va en varias, sin cortar palabras. Quien lo
 * contiene necesita `container-type: inline-size`.
 */
export function FitText({ children, className = "", like = [] }: FitTextProps) {
  const texts = [children, ...like];
  const letters = {
    "--letters": longest(texts),
    "--longest-word": longest(texts.flatMap((text) => text.split(/[ -]/))),
  } as CSSProperties;
  return (
    <span className={`${styles.fit} ${className}`} style={letters}>
      {children}
    </span>
  );
}

const longest = (texts: string[]) => Math.max(...texts.map((text) => text.length));
