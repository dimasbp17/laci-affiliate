import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Variabel publik VITE_* ditaruh di .dev.vars bersama secret (lihat .dev.vars.example), sedangkan Vite hanya
// membaca .env*. Vite juga membaca VITE_* dari process.env, jadi salin hanya yang berawalan VITE_ ke sana.
if (existsSync(".dev.vars")) {
  for (const [key, value] of Object.entries(parseEnv(readFileSync(".dev.vars", "utf8")))) {
    if (key.startsWith("VITE_")) process.env[key] ??= value;
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare({ viteEnvironment: { name: "worker" } })],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "@shared": path.resolve(import.meta.dirname, "./shared"),
    },
  },
  environments: {
    worker: { build: { sourcemap: true } },
  },
});
