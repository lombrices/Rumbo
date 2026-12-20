/** Jugador con sesión iniciada, tal como lo ve el resto de la API. */
export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
}

declare global {
  // Passport y los guards de sesión dejan al jugador en `req.user`.
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface User extends SessionUser {}
  }
}
