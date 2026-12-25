import Link from "next/link";
import { Suspense } from "react";
import buttons from "@/components/button.module.css";
import { UserMenu } from "@/components/user-menu";
import { getAtlas } from "@/lib/atlas";
import { getContinents } from "@/lib/countries";
import { getProgress } from "@/lib/progress";
import { GamePicker } from "./game-picker";
import { GamePickerSkeleton } from "./game-picker-skeleton";
import styles from "./home.module.css";

async function Game() {
  // Antes que los países: así Next.js no los pide al compilar (ver getAtlas).
  const [capitals, flags] = await Promise.all([getProgress("capital"), getProgress("flag")]);
  const [countries, continents] = await Promise.all([getAtlas(), getContinents()]);
  return (
    <GamePicker
      countries={countries}
      continents={continents}
      progress={capitals && flags ? { capital: capitals, flag: flags } : null}
    />
  );
}

/** Inicio: se gira el globo y se juega en el continente que queda al frente. */
export default function Home() {
  return (
    <main>
      <div className={styles.screen}>
        <header className={styles.header}>
          <span className={styles.brand}>Rumbo</span>
          <nav className={styles.nav}>
            <Link href="/progreso" className={buttons.pill}>
              Mi mundo
            </Link>
            <Suspense fallback={null}>
              <UserMenu />
            </Suspense>
          </nav>
        </header>
        <h1 className={styles.title}>¿Dónde aterrizas hoy?</h1>
        <Suspense fallback={<GamePickerSkeleton />}>
          <Game />
        </Suspense>
      </div>

      <footer className={styles.about}>
        <p>
          Rumbo es un juego gratuito para aprender las capitales del mundo, con preguntas, con un
          globo y escribiéndolas, y también sus banderas. Puedes jugar sin cuenta. Si entras con
          Google, usamos tu nombre, tu correo y tu foto solo para reconocerte y guardar tu avance.
        </p>
        <nav aria-label="Más sobre Rumbo">
          <Link href="/privacidad">Política de privacidad</Link>
          <Link href="/paises">Lista de países</Link>
        </nav>
      </footer>
    </main>
  );
}
