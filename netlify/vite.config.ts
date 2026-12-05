import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const resolve = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  root: resolve("./client/"),
  publicDir: resolve("../public/"),
  plugins: [react()],
  css: { postcss: { plugins: [] } },
  build: { outDir: resolve("../dist/netlify/"), emptyOutDir: true }
});
