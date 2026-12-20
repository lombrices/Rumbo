import Link from "next/link";
import { Suspense } from "react";
import { UserMenu } from "@/components/user-menu";
import styles from "./home.module.css";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className={styles.main}>
      <div className={styles.account}>
        <Suspense fallback={null}>
          <UserMenu tone="dark" />
        </Suspense>
      </div>
      <h1 className={styles.title}>Rumbo</h1>
      <p className={styles.subtitle}>Aprende las capitales del mundo jugando.</p>
      <Suspense fallback={null}>
        <LoginError searchParams={searchParams} />
      </Suspense>
      <Link href="/leccion" className={styles.button}>
        Jugar una lección
      </Link>
      <Link href="/paises" className={styles.link}>
        Revisar la lista de países
      </Link>
    </main>
  );
}

/** Aviso cuando el login con Google no se completó (el backend vuelve con ?login=error). */
async function LoginError({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const { login } = await searchParams;
  if (login !== "error") return null;
  return (
    <p className={styles.notice} role="alert">
      No se pudo entrar con Google. Inténtalo otra vez.
    </p>
  );
}
