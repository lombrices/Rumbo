import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import { frontendOrigin } from './auth/auth.config.js';

/** Middleware comunes de la API; los usan main.ts y los tests e2e. */
export function configureApp(app: INestApplication): void {
  app.use(cookieParser());
  app.enableCors({
    origin: frontendOrigin(app.get(ConfigService)),
    credentials: true,
  });
}
