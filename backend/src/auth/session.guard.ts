import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { SESSION_COOKIE } from './auth.config.js';
import { AuthService } from './auth.service.js';
import type { SessionUser } from './auth.types.js';

/** Deja en `req.user` al jugador de la cookie de sesión, si la hay. No bloquea. */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const token: unknown = req.cookies?.[SESSION_COOKIE];
    if (typeof token === 'string' && token !== '') {
      const user = await this.auth.userFromToken(token);
      if (user) req.user = user;
    }
    return true;
  }
}

/** Como SessionGuard, pero responde 401 si no hay sesión. */
@Injectable()
export class RequireSessionGuard extends SessionGuard {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.canActivate(context);
    if (!context.switchToHttp().getRequest<Request>().user) {
      throw new UnauthorizedException(
        'Inicia sesión para guardar tu progreso.',
      );
    }
    return true;
  }
}

/** El jugador con sesión, o null. Usar junto a SessionGuard o RequireSessionGuard. */
export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext): SessionUser | null =>
    context.switchToHttp().getRequest<Request>().user ?? null,
);
