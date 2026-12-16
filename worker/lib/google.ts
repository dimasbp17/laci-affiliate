import { Google, OAuth2RequestError } from "arctic";
import { eq } from "drizzle-orm";
import type { GoogleAccessToken } from "@shared/api-types";
import type { Db } from "../db/client";
import { googleTokens } from "../db/schema";
import { decrypt, encrypt, importEncKey } from "./crypto";
import { HttpError } from "./http";

/** Jangan minta scope Drive lebih luas dari drive.file (hanya file yang dipilih user lewat Picker). */
export const GOOGLE_SCOPES = ["openid", "email", "profile", "https://www.googleapis.com/auth/drive.file"];

/** Access token dianggap habis sedikit lebih awal supaya tidak kedaluwarsa di tengah pemakaian. */
const EXPIRY_MARGIN_MS = 60_000;

type GoogleEnv = Pick<CloudflareBindings, "GOOGLE_CLIENT_ID" | "GOOGLE_CLIENT_SECRET" | "APP_URL" | "TOKEN_ENC_KEY">;

export function googleClient(env: GoogleEnv) {
  return new Google(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, `${env.APP_URL}/api/auth/google/callback`);
}

export const googleReauth = () =>
  new HttpError(403, "google_reauth", "Akses Google perlu disambungkan ulang. Keluar, lalu masuk lagi dengan Google.");

/** Enkripsi token dari Google untuk disimpan. */
export async function encryptGoogleTokens(
  env: GoogleEnv,
  t: { refreshToken: string; accessToken: string; accessExpiresAt: Date },
) {
  const key = await importEncKey(env.TOKEN_ENC_KEY);
  return {
    refreshTokenEnc: await encrypt(key, t.refreshToken),
    accessTokenEnc: await encrypt(key, t.accessToken),
    accessExpiresAt: t.accessExpiresAt,
    updatedAt: new Date(),
  };
}

/** Upsert token per pengguna. Sengaja sinkron supaya bisa masuk db.batch. */
export function googleTokensUpsert(db: Db, userId: number, values: Awaited<ReturnType<typeof encryptGoogleTokens>>) {
  return db
    .insert(googleTokens)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: googleTokens.userId, set: values });
}

/**
 * Access token Google yang masih berlaku untuk pengguna ini; refresh otomatis kalau habis.
 * Refresh ditolak Google (izin dicabut / token kedaluwarsa) → baris token dihapus, lempar google_reauth.
 */
export async function getGoogleAccessToken(env: GoogleEnv, db: Db, userId: number): Promise<GoogleAccessToken> {
  const row = await db.select().from(googleTokens).where(eq(googleTokens.userId, userId)).get();
  if (!row) throw googleReauth();
  const key = await importEncKey(env.TOKEN_ENC_KEY);

  if (row.accessTokenEnc && row.accessExpiresAt && row.accessExpiresAt.getTime() - EXPIRY_MARGIN_MS > Date.now()) {
    return { accessToken: await decrypt(key, row.accessTokenEnc), expiresAt: row.accessExpiresAt.toISOString() };
  }

  let tokens;
  try {
    tokens = await googleClient(env).refreshAccessToken(await decrypt(key, row.refreshTokenEnc));
  } catch (err) {
    if (err instanceof OAuth2RequestError && err.code === "invalid_grant") {
      await db.delete(googleTokens).where(eq(googleTokens.userId, userId));
      throw googleReauth();
    }
    console.error("Refresh token Google gagal", err);
    throw new HttpError(502, "google_unavailable", "Google sedang tidak bisa dihubungi. Coba lagi sebentar lagi.");
  }

  const accessToken = tokens.accessToken();
  const accessExpiresAt = tokens.accessTokenExpiresAt();
  await db
    .update(googleTokens)
    .set({ accessTokenEnc: await encrypt(key, accessToken), accessExpiresAt, updatedAt: new Date() })
    .where(eq(googleTokens.userId, userId));
  return { accessToken, expiresAt: accessExpiresAt.toISOString() };
}
