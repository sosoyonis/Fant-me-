import { defineConfig } from 'vite';
/** Chemins relatifs : le dossier dist/ fonctionne dans n'importe quel sous-répertoire. */
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 2500, assetsInlineLimit: 0 },
  server: { port: 5173, host: '127.0.0.1' },
  preview: { port: 4173, host: '127.0.0.1' },
});
