import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import {
  cookieOptions,
  GOOGLE_CONFIG,
  type GoogleConfig,
  readGoogleConfig,
} from './auth.config.js';
import { AuthController } from './auth.controller.js';
import { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import { GoogleStrategy } from './google.strategy.js';
import { RequireSessionGuard, SessionGuard } from './session.guard.js';

@Module({
  imports: [PassportModule],
  controllers: [AuthController],
  providers: [
    AuthRepository,
    AuthService,
    SessionGuard,
    RequireSessionGuard,
    {
      provide: GOOGLE_CONFIG,
      inject: [ConfigService],
      useFactory: readGoogleConfig,
    },
    {
      // Sin credenciales la API arranca igual; /auth/google responde 503.
      provide: GoogleStrategy,
      inject: [GOOGLE_CONFIG, ConfigService, AuthService],
      useFactory: (
        google: GoogleConfig | null,
        config: ConfigService,
        auth: AuthService,
      ) =>
        google ? new GoogleStrategy(google, cookieOptions(config), auth) : null,
    },
  ],
  exports: [AuthService, SessionGuard, RequireSessionGuard],
})
export class AuthModule {}
