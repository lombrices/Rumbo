import type { ConfigService } from '@nestjs/config';
import type { CookieOptions } from 'express';

export const SESSION_COOKIE = 'rumbo_session';
export const OAUTH_STATE_COOKIE = 'rumbo_oauth_state';
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 días
export const OAUTH_STATE_TTL_MS = 10 * 60 * 1000; // 10 minutos

/** Token de inyección de la configuración de Google (null si falta). */
export const GOOGLE_CONFIG = Symbol('GOOGLE_CONFIG');

export interface GoogleConfig {
  clientID: string;
  clientSecret: string;
  callbackURL: string;
}

/** Configuración del login con Google, o null si no está en el .env. */
export function readGoogleConfig(config: ConfigService): GoogleConfig | null {
  const clientID = config.get<string>('GOOGLE_CLIENT_ID');
  const clientSecret = config.get<string>('GOOGLE_CLIENT_SECRET');
  if (!clientID || !clientSecret) return null;
  return {
    clientID,
    clientSecret,
    callbackURL:
      config.get<string>('GOOGLE_CALLBACK_URL') ??
      'http://localhost:3001/auth/google/callback',
  };
}

export function frontendOrigin(config: ConfigService): string {
  return config.get<string>('FRONTEND_ORIGIN') ?? 'http://localhost:3000';
}

/**
 * Opciones de las cookies de sesión. En local el frontend (3000/3002) y el
 * backend (3001) comparten el host `localhost`, así que la cookie llega a los
 * dos. En producción, SESSION_COOKIE_DOMAIN permite compartirla entre
 * subdominios (por ejemplo, `.rumbo.app`).
 */
export function cookieOptions(config: ConfigService): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.get<string>('NODE_ENV') === 'production',
    path: '/',
    domain: config.get<string>('SESSION_COOKIE_DOMAIN') || undefined,
  };
}
