import { defineConfig } from 'vite';

export default defineConfig({
  // Vite's JSX transform can use React's runtime directly without a plugin.
  esbuild: { jsx: 'automatic' },
  server: { port: 5173, strictPort: true },
});
