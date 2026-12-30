import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// Tout est regroupé dans un seul fichier HTML : jouable hors ligne, par double-clic.
export default defineConfig({ base: './', plugins: [viteSingleFile()], build: { target: 'es2022', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 9000 } });
