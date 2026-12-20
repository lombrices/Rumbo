import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { CookieOptions, Request } from 'express';
import { OAUTH_STATE_COOKIE, OAUTH_STATE_TTL_MS } from './auth.config.js';

type StoreCallback = (err: Error | null, state?: string) => void;
type VerifyCallback = (
  err: Error | null,
  ok: boolean,
  info?: { message: string },
) => void;

/**
 * Guarda el parámetro `state` de OAuth en una cookie en lugar de una sesión de
 * Express, para proteger el login contra CSRF sin estado en el servidor.
 */
export class CookieStateStore {
  constructor(private readonly cookie: CookieOptions) {}

  store(req: Request, callback: StoreCallback): void {
    const state = randomBytes(24).toString('base64url');
    req.res?.cookie(OAUTH_STATE_COOKIE, state, {
      ...this.cookie,
      maxAge: OAUTH_STATE_TTL_MS,
    });
    callback(null, state);
  }

  verify(req: Request, state: string, callback: VerifyCallback): void {
    const expected: unknown = req.cookies?.[OAUTH_STATE_COOKIE];
    req.res?.clearCookie(OAUTH_STATE_COOKIE, this.cookie);
    if (typeof expected === 'string' && sameString(expected, state)) {
      callback(null, true);
    } else {
      callback(null, false, { message: 'El estado del login no coincide.' });
    }
  }
}

function sameString(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
