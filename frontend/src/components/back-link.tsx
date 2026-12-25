import Link from "next/link";
import styles from "./back-link.module.css";

/** La flecha para volver al inicio. */
export function BackLink({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`${styles.back} ${className}`} aria-label="Volver al inicio">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14 4L6 12L14 20" />
      </svg>
    </Link>
  );
}
