import { logout } from "@/app/actions/auth";
import { getCurrentUser, googleLoginUrl } from "@/lib/auth";
import { GoogleIcon } from "./google-icon";
import styles from "./user-menu.module.css";

/** El jugador con sesión y el botón para salir, o el aviso de invitado con "Entrar con Google". */
export async function UserMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className={styles.guest}>
        <span className={styles.guestNote}>Invitado: tu progreso no se guarda</span>
        <a href={googleLoginUrl()} className={styles.login}>
          <GoogleIcon />
          Entrar con Google
        </a>
      </div>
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
