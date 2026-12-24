import Link from "next/link";
import { Suspense } from "react";
import { UserMenu } from "@/components/user-menu";
import { getContinents } from "@/lib/countries";
import { GamePicker } from "./game-picker";
import styles from "./home.module.css";

async function Game() {
  return <GamePicker continents={await getContinents()} />;
}

/** Inicio: se juega de inmediato; iniciar sesión queda arriba a la derecha. */
export default function Home() {
  return (
    <main>
      <header className={styles.hero}>
        <div className={styles.topBar}>
          <span className={styles.brand}>Rumbo</span>
          <Suspense fallback={null}>
            <UserMenu />
          </Suspense>
        </div>
        <div className={styles.heroText}>
          <h1>Aprende las capitales del mundo jugando</h1>
          <p>Lecciones cortas de 10 preguntas. Elige cómo jugar y un continente.</p>
        </div>
      </header>

      <section className={styles.content}>
        <div className={styles.panel}>
          <Suspense fallback={<p className={styles.status}>Cargando continentes…</p>}>
            <Game />
          </Suspense>
        </div>
        <Link href="/progreso" className={styles.progressLink}>
          <span className={styles.progressTitle}>Tu mapa del mundo</span>
          <span className={styles.progressText}>Mira cómo se colorea con lo que aprendes</span>
        </Link>
        <Link href="/paises" className={styles.footerLink}>
          Revisar la lista de países
        </Link>
        <footer className={styles.about}>
          <p>
            Rumbo es un juego gratuito para aprender las capitales del mundo, con preguntas, con un
            mapa y escribiéndolas, y también sus banderas. Puedes jugar sin cuenta. Si entras con Google, usamos tu nombre, tu correo y tu
            foto solo para reconocerte y guardar tu avance.
          </p>
          <Link href="/privacidad">Política de privacidad</Link>
        </footer>
      </section>
    </main>
  );
}
