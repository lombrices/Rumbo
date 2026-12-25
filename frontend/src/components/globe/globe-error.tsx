import buttons from "@/components/button.module.css";
import styles from "./globe-error.module.css";

/** Aviso de que no llegaron las formas de los países. Va en el área `globe` de la grilla. */
export function GlobeError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className={styles.error} role="alert">
      <p>No se pudo cargar el mapa.</p>
      <button type="button" className={buttons.primary} onClick={onRetry}>
        Reintentar
      </button>
    </div>
  );
}
