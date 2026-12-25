import styles from "./globe.module.css";

/** El globo sin países, mientras se prepara la página. Va en la misma grilla que `Globe`. */
export function GlobePlaceholder() {
  return (
    <div className={styles.window}>
      <div className={styles.spot} />
    </div>
  );
}
