import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  root: at("."), base: "./",
  define: { "process.env": "({})" },
  resolve: { alias: [
    { find: "next/link", replacement: at("./router.tsx") }, { find: "next/navigation", replacement: at("./router.tsx") },
    { find: "@/lib/platform", replacement: at("./platform.ts") }, { find: "@/lib/use-status", replacement: at("./use-status.ts") },
    { find: "@/components/auth-form", replacement: at("./auth-form.tsx") },
    { find: /^(@\/lib|\.)\/backend$/, replacement: at("./backend.ts") },
    { find: /^@\//, replacement: `${at("../src")}/` },
  ] },
  build: { outDir: at("./dist"), emptyOutDir: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 2000, rollupOptions: { output: { entryFileNames: "assets/vyron.js", chunkFileNames: "assets/[name].js", assetFileNames: "assets/[name][extname]" } } },
});
