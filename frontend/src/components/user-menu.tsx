import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import buttons from "./button.module.css";
import styles from "./user-menu.module.css";

/** "Entrar", o la foto del jugador con sesión: al tocarla aparecen su nombre y "Salir". */
export async function UserMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <Link href="/entrar" className={buttons.pill}>
        Entrar
      </Link>
    );
  }

  return (
    <>
      <button
        type="button"
        popoverTarget="cuenta"
        className={styles.avatar}
        aria-label={`Cuenta de ${user.displayName}`}
      >
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- foto externa de Google, pequeña
          <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" />
        ) : (
          user.displayName.slice(0, 1).toUpperCase()
        )}
      </button>
      <div id="cuenta" popover="auto" className={styles.menu}>
        <p>{user.displayName}</p>
        <form action={logout}>
          <button type="submit" className={buttons.secondary}>
            Salir
          </button>
        </form>
      </div>
    </>
  );
}
