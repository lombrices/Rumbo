import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Cada archivo borra y recrea el esquema de la misma base: uno a la vez.
    fileParallelism: false,
    // Carga TEST_DATABASE_URL desde .env si existe.
    env: loadEnv(mode, process.cwd(), ''),
  },
}));
