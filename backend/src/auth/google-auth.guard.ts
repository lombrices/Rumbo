import {
  type ExecutionContext,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { GOOGLE_CONFIG, type GoogleConfig } from './auth.config.js';
import type { SessionUser } from './auth.types.js';

/**
 * Lleva a Google y procesa la vuelta. Si el login falla (el jugador cancela,
 * el state no coincide...), no lanza error: deja `req.user` vacío para que el
 * controlador vuelva a la web con un aviso.
 */
@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
  private readonly logger = new Logger(GoogleAuthGuard.name);

  constructor(
    @Inject(GOOGLE_CONFIG) private readonly google: GoogleConfig | null,
  ) {
    super();
  }

  canActivate(context: ExecutionContext) {
    if (!this.google) {
      throw new ServiceUnavailableException(
        'El login con Google no está configurado: define GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en backend/.env.',
      );
    }
    return super.canActivate(context);
  }

  handleRequest<TUser = SessionUser>(err: unknown, user: TUser | false): TUser {
    if (err) {
      const detail = err instanceof Error ? err.message : JSON.stringify(err);
      this.logger.warn(`Login con Google fallido: ${detail}`);
    }
    return (user || undefined) as TUser;
  }
}
