import { defineConfig } from 'vite';
/** Chemins relatifs : le dossier dist/ fonctionne dans n'importe quel sous-répertoire. Mode « xbox » : ressources allégées par tools/xbox.py. */
export default defineConfig(({ mode }) => ({
  base: './',
  publicDir: mode === 'xbox' ? 'public-xbox' : 'public',
  build: { target: 'es2022', chunkSizeWarningLimit: 2500, assetsInlineLimit: 0, outDir: mode === 'xbox' ? 'dist-xbox' : 'dist' },
  server: { port: 5173, host: '127.0.0.1' },
  preview: { port: 4173, host: '127.0.0.1' },
}));
