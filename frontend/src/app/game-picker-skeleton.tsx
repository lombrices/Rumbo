import { GlobePlaceholder } from "@/components/globe/globe-placeholder";
import { MODES } from "./game-modes";
import styles from "./home.module.css";

/** El inicio mientras llegan los países: ocupa el mismo lugar, para que nada salte. */
export function GamePickerSkeleton() {
  return (
    <>
      <div className={styles.status} aria-hidden="true">
        <p>&nbsp;</p>
      </div>
      <GlobePlaceholder />
      <section className={styles.panel} aria-label="Cargando el juego" aria-busy="true">
        <div className={styles.modes}>
          {MODES.map((m) => (
            <span key={m.id} className={styles.mode}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {m.icon}
              </svg>
              {m.name}
            </span>
          ))}
        </div>
        <p className={styles.description}>&nbsp;</p>
        <div className={styles.continents} aria-hidden="true">
          {["Europa", "América", "Asia", "África", "Oceanía"].map((name) => (
            <span key={name} className={`${styles.continent} ${styles.waiting}`}>
              {name}
            </span>
          ))}
        </div>
        <span className={styles.playWaiting} />
      </section>
    </>
  );
}
