import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Carga TEST_DATABASE_URL desde .env si existe.
    env: loadEnv(mode, process.cwd(), ''),
  },
}));
