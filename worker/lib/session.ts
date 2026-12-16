import { eq, lt } from "drizzle-orm";
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { Me } from "@shared/api-types";
import type { Db } from "../db/client";
import { sessions, users } from "../db/schema";
import { randomToken, sha256Hex } from "./crypto";

export const SESSION_COOKIE = "laci_sid";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** Sesi diperpanjang otomatis (rolling) kalau sisa umurnya kurang dari ini. */
const RENEW_THRESHOLD_MS = 15 * 24 * 60 * 60 * 1000;

/** Secure hanya di HTTPS; di http://localhost cookie Secure tidak disimpan browser. */
export function isHttps(c: Context): boolean {
  return new URL(c.req.url).protocol === "https:";
}

/** Lax, bukan Strict: cookie harus ikut terkirim saat kembali dari redirect Google. */
function writeCookie(c: Context, token: string, expiresAt: Date) {
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isHttps(c),
    sameSite: "Lax",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(c: Context) {
  deleteCookie(c, SESSION_COOKIE, { path: "/", secure: isHttps(c), httpOnly: true, sameSite: "Lax" });
}

/** Statement insert sesi baru (untuk db.batch) + fungsi yang menulis cookie-nya setelah batch berhasil. */
export async function newSession(c: Context, db: Db, userId: number) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const insert = db.insert(sessions).values({ userId, tokenHash: await sha256Hex(token), expiresAt });
  return { insert, commit: () => writeCookie(c, token, expiresAt) };
}

export async function readSession(c: Context, db: Db): Promise<{ id: number; user: Me } | null> {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token || token.length > 100) return null;
  const row = await db
    .select({
      id: sessions.id,
      expiresAt: sessions.expiresAt,
      user: { id: users.id, email: users.email, nama: users.nama, foto: users.foto, role: users.role },
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.tokenHash, await sha256Hex(token)))
    .get();
  if (!row) {
    clearSessionCookie(c);
    return null;
  }
  const now = Date.now();
  if (row.expiresAt.getTime() <= now) {
    await db.delete(sessions).where(eq(sessions.id, row.id));
    clearSessionCookie(c);
    return null;
  }
  if (row.expiresAt.getTime() - now < RENEW_THRESHOLD_MS) {
    const expiresAt = new Date(now + SESSION_TTL_MS);
    await db.update(sessions).set({ expiresAt }).where(eq(sessions.id, row.id));
    writeCookie(c, token, expiresAt);
  }
  return { id: row.id, user: row.user };
}

export function deleteSession(db: Db, id: number) {
  return db.delete(sessions).where(eq(sessions.id, id));
}

export function deleteExpiredSessions(db: Db) {
  return db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
}
