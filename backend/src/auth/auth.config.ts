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
      `${vercelOrigin(config) ?? 'http://localhost:3001'}/auth/google/callback`,
  };
}

export function frontendOrigin(config: ConfigService): string {
  return (
    config.get<string>('FRONTEND_ORIGIN') ??
    vercelOrigin(config) ??
    'http://localhost:3000'
  );
}

/**
 * Dirección de producción en Vercel, donde la web y el login comparten dominio
 * (ver vercel.json). Vercel define la variable, sin protocolo.
 */
function vercelOrigin(config: ConfigService): string | null {
  const host = config.get<string>('VERCEL_PROJECT_PRODUCTION_URL');
  return host ? `https://${host}` : null;
}

/**
 * Opciones de las cookies de sesión. En local el frontend (3000/3002) y el
 * backend (3001) comparten el host `localhost`, así que la cookie llega a los
 * dos. En Vercel ambos responden en el mismo dominio. Si algún día se separan
 * en subdominios, SESSION_COOKIE_DOMAIN permite compartirla (`.rumbo.app`).
 */
export function cookieOptions(config: ConfigService): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: frontendOrigin(config).startsWith('https://'),
    path: '/',
    domain: config.get<string>('SESSION_COOKIE_DOMAIN') || undefined,
  };
}
