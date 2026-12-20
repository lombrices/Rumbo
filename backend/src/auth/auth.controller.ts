import {
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import {
  cookieOptions,
  frontendOrigin,
  SESSION_COOKIE,
} from './auth.config.js';
import { AuthService } from './auth.service.js';
import type { SessionUser } from './auth.types.js';
import { GoogleAuthGuard } from './google-auth.guard.js';
import { CurrentUser, RequireSessionGuard } from './session.guard.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  /** GET /auth/google: redirige a la pantalla de login de Google. */
  @Get('google')
  @UseGuards(GoogleAuthGuard)
  startGoogleLogin(): void {
    // Passport responde con la redirección.
  }

  /** GET /auth/google/callback: Google vuelve aquí; abre la sesión y vuelve a la web. */
  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  async finishGoogleLogin(
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const origin = frontendOrigin(this.config);
    if (!req.user) {
      res.redirect(`${origin}/entrar?login=error`);
      return;
    }
    const { token, expiresAt } = await this.auth.startSession(req.user.id);
    res.cookie(SESSION_COOKIE, token, {
      ...cookieOptions(this.config),
      expires: expiresAt,
    });
    res.redirect(`${origin}/`);
  }

  /** GET /auth/me: el jugador con sesión, o 401. */
  @Get('me')
  @UseGuards(RequireSessionGuard)
  me(@CurrentUser() user: SessionUser): SessionUser {
    return user;
  }

  /** POST /auth/logout: cierra la sesión en la base y borra la cookie. */
  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const token: unknown = req.cookies?.[SESSION_COOKIE];
    if (typeof token === 'string' && token !== '') {
      await this.auth.endSession(token);
    }
    res.clearCookie(SESSION_COOKIE, cookieOptions(this.config));
  }
}
