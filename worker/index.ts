import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { HTTPException } from "hono/http-exception";
import type { ApiErrorBody } from "@shared/api-types";
import { getDb } from "./db/client";
import { HttpError } from "./lib/http";
import { readSession } from "./lib/session";
import { akunRoutes } from "./routes/akun";
import { authRoutes } from "./routes/auth";
import { dashboardRoutes } from "./routes/dashboard";
import { googleRoutes } from "./routes/google";
import { cariLinkRoutes } from "./routes/cari-link";
import { kontenRoutes } from "./routes/konten";
import { kontenFileRoutes } from "./routes/konten-file";
import { tagRoutes } from "./routes/tag";
import { templateRoutes } from "./routes/template";
import type { AppEnv } from "./types";

const app = new Hono<AppEnv>().basePath("/api");

app.use("*", async (c, next) => {
  await next();
  c.header("X-Robots-Tag", "noindex, nofollow");
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "no-referrer");
  // Rute boleh mengatur cache sendiri (mis. thumbnail); sisanya tidak pernah di-cache.
  if (!c.res.headers.has("Cache-Control")) c.header("Cache-Control", "no-store");
});

app.use("*", csrf());

app.use("*", async (c, next) => {
  c.set("db", getDb(c.env));
  await next();
});

/** Endpoint tanpa sesi. Selain ini wajib login. */
const PUBLIC_PATHS = new Set(["/api/health", "/api/auth/status", "/api/auth/google/login", "/api/auth/google/callback"]);

app.use("*", async (c, next) => {
  if (PUBLIC_PATHS.has(c.req.path)) return next();
  const session = await readSession(c, c.get("db"));
  if (!session) return c.json<ApiErrorBody>({ error: { code: "unauthenticated", message: "Sesi berakhir, silakan masuk lagi" } }, 401);
  c.set("sessionId", session.id);
  c.set("user", session.user);
  return next();
});

app.get("/health", async (c) => {
  const db = await c.env.DB.prepare("select 1 as ok").first<{ ok: number }>();
  return c.json({ ok: true, db: db?.ok === 1 });
});

app.route("/auth", authRoutes);
app.route("/google", googleRoutes);
app.route("/konten", kontenRoutes);
app.route("/konten-file", kontenFileRoutes);
app.route("/cari-link", cariLinkRoutes);
app.route("/tag", tagRoutes);
app.route("/akun", akunRoutes);
app.route("/template", templateRoutes);
app.route("/dashboard", dashboardRoutes);

app.notFound((c) => c.json<ApiErrorBody>({ error: { code: "not_found", message: "Tidak ditemukan" } }, 404));

app.onError((err, c) => {
  if (err instanceof HttpError) {
    return c.json<ApiErrorBody>({ error: { code: err.code, message: err.message } }, err.status);
  }
  if (err instanceof HTTPException) {
    const message = err.status === 403 ? "Permintaan ditolak" : err.message || "Permintaan tidak valid";
    return c.json<ApiErrorBody>({ error: { code: `http_${err.status}`, message } }, err.status);
  }
  console.error(err);
  return c.json<ApiErrorBody>({ error: { code: "internal", message: "Terjadi kesalahan di server" } }, 500);
});

export default app;
