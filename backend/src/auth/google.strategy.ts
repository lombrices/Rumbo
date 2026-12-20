import { PassportStrategy } from '@nestjs/passport';
import type { CookieOptions } from 'express';
import {
  type Profile,
  Strategy,
  type StrategyOptions,
} from 'passport-google-oauth20';
import type { GoogleConfig } from './auth.config.js';
import type { AuthService } from './auth.service.js';
import type { SessionUser } from './auth.types.js';
import { CookieStateStore } from './oauth-state-store.js';

/** Estrategia de Passport para "Entrar con Google". Se registra solo si hay credenciales. */
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    google: GoogleConfig,
    cookie: CookieOptions,
    private readonly auth: AuthService,
  ) {
    super({
      ...google,
      scope: ['openid', 'email', 'profile'],
      // passport-oauth2 elige la firma según la aridad de store/verify (2 y 3
      // argumentos); los tipos solo declaran las sobrecargas.
      store: new CookieStateStore(cookie) as unknown as NonNullable<
        StrategyOptions['store']
      >,
    });
  }

  validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ): Promise<SessionUser> {
    return this.auth.loginWithGoogle(profile);
  }
}
