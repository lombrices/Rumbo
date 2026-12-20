import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';

/** Middleware comunes de la API; los usan main.ts y los tests e2e. */
export function configureApp(app: INestApplication): void {
  app.use(cookieParser());
  app.enableCors({
    origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
  });
}
