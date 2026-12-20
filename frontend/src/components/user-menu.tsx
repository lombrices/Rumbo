import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { GoogleIcon } from "./google-icon";
import styles from "./user-menu.module.css";

/** "Iniciar sesión" (lleva a /entrar) o el jugador con sesión y el botón para salir. */
export async function UserMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <Link href="/entrar" className={styles.login}>
        <GoogleIcon />
        Iniciar sesión
      </Link>
    );
  }

  return (
    <div className={styles.user}>
      {user.avatarUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- foto externa de Google, pequeña
        <img src={user.avatarUrl} alt="" className={styles.avatar} referrerPolicy="no-referrer" />
      )}
      <span className={styles.name}>{user.displayName}</span>
      <form action={logout}>
        <button type="submit" className={styles.logout}>
          Salir
        </button>
      </form>
    </div>
  );
}
