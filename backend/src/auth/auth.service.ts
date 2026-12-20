import { createHash, randomBytes } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { Profile } from 'passport-google-oauth20';
import { SESSION_TTL_MS } from './auth.config.js';
import { AuthRepository } from './auth.repository.js';
import type { SessionUser } from './auth.types.js';

@Injectable()
export class AuthService {
  constructor(private readonly repository: AuthRepository) {}

  /** Jugador de una cuenta de Google; la crea la primera vez. */
  async loginWithGoogle(profile: Profile): Promise<SessionUser> {
    const email = profile.emails?.find((e) => e.verified)?.value;
    if (!email) {
      throw new UnauthorizedException(
        'La cuenta de Google no tiene un email verificado.',
      );
    }
    return this.repository.upsertGoogleUser({
      googleId: profile.id,
      email: email.toLowerCase(),
      displayName: profile.displayName || email,
      avatarUrl: profile.photos?.[0]?.value ?? null,
    });
  }

  /** Abre una sesión y devuelve el token para la cookie. */
  async startSession(
    userId: string,
    now = new Date(),
  ): Promise<{ token: string; expiresAt: Date }> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
    await this.repository.createSession(userId, hashToken(token), expiresAt);
    return { token, expiresAt };
  }

  userFromToken(token: string): Promise<SessionUser | null> {
    return this.repository.findUserBySession(hashToken(token));
  }

  endSession(token: string): Promise<void> {
    return this.repository.deleteSession(hashToken(token));
  }
}

/** En la base solo queda el hash: un volcado de la tabla no sirve para entrar. */
export function hashToken(token: string): Buffer {
  return createHash('sha256').update(token).digest();
}
