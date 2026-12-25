import type { ReactNode } from "react";
import { BackLink } from "./back-link";
import styles from "./sheet-page.module.css";

interface SheetPageProps {
  title: string;
  /** Lo que va bajo el título. */
  lead: string;
  /** Deja lugar para una tabla; sin esto, el ancho es cómodo para leer. */
  wide?: boolean;
  children: ReactNode;
}

/** Página de texto: el título sobre el amarillo y el contenido en una hoja blanca. */
export function SheetPage({ title, lead, wide = false, children }: SheetPageProps) {
  return (
    <main className={`${styles.page} ${wide ? styles.wide : ""}`}>
      <header className={styles.header}>
        <BackLink className={styles.back} />
        <h1>{title}</h1>
        <p>{lead}</p>
      </header>
      <div className={styles.sheet}>{children}</div>
    </main>
  );
}
