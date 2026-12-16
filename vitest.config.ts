import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
  resolve: { alias: { obsidian: resolve(__dirname, 'test/obsidian-stub.ts') } },
  test: { include: ['src/**/*.test.{ts,tsx}'] },
});
