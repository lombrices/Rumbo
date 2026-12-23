import { ConfigService } from '@nestjs/config';
import {
  cookieOptions,
  frontendOrigin,
  readGoogleConfig,
} from './auth.config.js';

const google = { GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secreto' };
// `internalConfig` tiene prioridad sobre process.env.
const configWith = (values: Record<string, string>) =>
  new ConfigService({ ...google, ...values });

describe('configuración del login', () => {
  it('en local usa los puertos por defecto y una cookie sin Secure', () => {
    const config = configWith({});
    expect(frontendOrigin(config)).toBe('http://localhost:3000');
    expect(readGoogleConfig(config)?.callbackURL).toBe(
      'http://localhost:3001/auth/google/callback',
    );
    expect(cookieOptions(config).secure).toBe(false);
  });

  it('en Vercel usa el dominio de producción para la web y para Google', () => {
    const config = configWith({
      VERCEL_PROJECT_PRODUCTION_URL: 'rumbo.vercel.app',
    });
    expect(frontendOrigin(config)).toBe('https://rumbo.vercel.app');
    expect(readGoogleConfig(config)?.callbackURL).toBe(
      'https://rumbo.vercel.app/auth/google/callback',
    );
    expect(cookieOptions(config).secure).toBe(true);
  });

  it('las variables explícitas tienen prioridad', () => {
    const config = configWith({
      VERCEL_PROJECT_PRODUCTION_URL: 'rumbo.vercel.app',
      FRONTEND_ORIGIN: 'https://rumbo.app',
      GOOGLE_CALLBACK_URL: 'https://api.rumbo.app/auth/google/callback',
    });
    expect(frontendOrigin(config)).toBe('https://rumbo.app');
    expect(readGoogleConfig(config)?.callbackURL).toBe(
      'https://api.rumbo.app/auth/google/callback',
    );
  });
});
