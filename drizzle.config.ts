import { defineConfig } from "drizzle-kit";

// Drizzle Kit hanya untuk MEMBUAT SQL migrasi. Menerapkannya lewat wrangler:
//   pnpm db:migrate:local   /   pnpm db:migrate:remote
export default defineConfig({
  dialect: "sqlite",
  schema: "./worker/db/schema.ts",
  out: "./migrations",
});
