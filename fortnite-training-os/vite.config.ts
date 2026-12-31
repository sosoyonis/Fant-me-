import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Le build produit un unique dist/index.html, ouvrable d'un double-clic.
export default defineConfig({ base: './', plugins: [react(), viteSingleFile()] });
