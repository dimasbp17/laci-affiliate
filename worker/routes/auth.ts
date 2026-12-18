import { decodeIdToken, generateCodeVerifier, generateState } from "arctic";
import { eq } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { AuthStatus } from "@shared/api-types";
import { googleTokens, users } from "../db/schema";
import { decrypt, importEncKey } from "../lib/crypto";
import { encryptGoogleTokens, GOOGLE_SCOPES, googleClient, googleTokensUpsert } from "../lib/google";
import { clearSessionCookie, deleteExpiredSessions, deleteSession, isHttps, newSession, readSession } from "../lib/session";
import type { AppEnv } from "../types";

export const authRoutes = new Hono<AppEnv>();

const STATE_COOKIE = "laci_oauth_state";
const VERIFIER_COOKIE = "laci_oauth_verifier";
/** Tanda putaran kedua: kotak Drive tidak dicentang, pengguna dikirim balik ke Google sekali untuk izin Drive saja. */
const ULANG_COOKIE = "laci_oauth_ulang";
const OAUTH_COOKIE_PATH = "/api/auth/google";
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";

function clearOAuthCookies(c: Context) {
  for (const name of [STATE_COOKIE, VERIFIER_COOKIE, ULANG_COOKIE]) {
    deleteCookie(c, name, { path: OAUTH_COOKIE_PATH, secure: isHttps(c), httpOnly: true, sameSite: "Lax" });
  }
}

/** Status login untuk halaman /masuk dan pelindung halaman setelah login. Publik. */
authRoutes.get("/status", async (c) => {
  const session = await readSession(c, c.get("db"));
  return c.json<AuthStatus>({ user: session?.user ?? null });
});

/**
 * Ke layar persetujuan Google: state + PKCE verifier disimpan di cookie singkat.
 * `ulang` = sub akun yang baru saja lupa mencentang Drive: akun yang sama langsung dipakai (login_hint) dan
 * include_granted_scopes membuat Google hanya menanyakan izin yang belum diberikan.
 */
function keGoogle(c: Context, ulang?: string) {
  const state = generateState();
  const verifier = generateCodeVerifier();
  const url = googleClient(c.env).createAuthorizationURL(state, verifier, GOOGLE_SCOPES);
  // offline + consent: Google selalu mengirim refresh token. select_account: daftar akun selalu muncul, supaya bisa ganti akun.
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", ulang ? "consent" : "select_account consent");
  if (ulang) {
    url.searchParams.set("login_hint", ulang);
    url.searchParams.set("include_granted_scopes", "true");
  }
  // Lax (bukan Strict): cookie harus terkirim saat Google me-redirect balik ke callback.
  const opts = { path: OAUTH_COOKIE_PATH, secure: isHttps(c), httpOnly: true, sameSite: "Lax", maxAge: 600 } as const;
  setCookie(c, STATE_COOKIE, state, opts);
  setCookie(c, VERIFIER_COOKIE, verifier, opts);
  if (ulang) setCookie(c, ULANG_COOKIE, "1", opts);
  return c.redirect(url.toString());
}

/** Mulai login. Publik. */
authRoutes.get("/google/login", (c) => keGoogle(c));

/**
 * Kembali dari Google. Semua kegagalan diarahkan ke /masuk?error=<kode> (lihat src/pages/masuk/masuk.tsx).
 * Publik.
 */
authRoutes.get("/google/callback", async (c) => {
  const { code, state, error } = c.req.query();
  const savedState = getCookie(c, STATE_COOKIE);
  const verifier = getCookie(c, VERIFIER_COOKIE);
  const sudahUlang = getCookie(c, ULANG_COOKIE) === "1";
  clearOAuthCookies(c);

  // Batal di putaran kedua = menolak izin Drive, bukan membatalkan login.
  if (error) return c.redirect(sudahUlang ? "/masuk?error=izin_drive" : "/masuk?error=batal");
  if (!code || !state || !savedState || !verifier || state !== savedState) return c.redirect("/masuk?error=kedaluwarsa");

  try {
    const tokens = await googleClient(c.env).validateAuthorizationCode(code, verifier);
    // Pengguna bisa tidak mencentang izin Drive di layar persetujuan Google.
    if (!tokens.hasScopes() || !tokens.scopes().includes(DRIVE_SCOPE)) {
      // Hanya nama izin, tanpa email/token: untuk melacak seberapa sering kotak Drive terlewat.
      console.warn("Login tanpa izin Drive", { ulang: sudahUlang, scopes: tokens.hasScopes() ? tokens.scopes() : null });
      if (sudahUlang) return c.redirect("/masuk?error=izin_drive");
      // Sekali saja: kembali ke Google untuk izin Drive, tanpa halaman error di tengah.
      return keGoogle(c, (decodeIdToken(tokens.idToken()) as { sub: string }).sub);
    }
    if (!tokens.hasRefreshToken()) return c.redirect("/masuk?error=gagal");

    // id_token diterima langsung dari endpoint token Google lewat HTTPS, jadi tidak perlu verifikasi tanda tangan.
    const claims = decodeIdToken(tokens.idToken()) as { sub: string; email: string; name?: string; picture?: string };
    const profile = { email: claims.email, nama: claims.name || claims.email, foto: claims.picture ?? null };

    const db = c.get("db");
    const user = await db
      .insert(users)
      .values({ googleSub: claims.sub, ...profile })
      .onConflictDoUpdate({ target: users.googleSub, set: profile })
      .returning({ id: users.id })
      .get();

    const enc = await encryptGoogleTokens(c.env, {
      refreshToken: tokens.refreshToken(),
      accessToken: tokens.accessToken(),
      accessExpiresAt: tokens.accessTokenExpiresAt(),
    });
    const session = await newSession(c, db, user.id);
    await db.batch([googleTokensUpsert(db, user.id, enc), session.insert]);
    session.commit();

    c.executionCtx.waitUntil(deleteExpiredSessions(db));
    return c.redirect("/beranda");
  } catch (err) {
    console.error("Login Google gagal", err);
    return c.redirect("/masuk?error=gagal");
  }
});

/* ----- Di bawah ini wajib sesi (middleware di worker/index.ts) ----- */

authRoutes.post("/logout", async (c) => {
  await deleteSession(c.get("db"), c.get("sessionId"));
  clearSessionCookie(c);
  return c.json({ ok: true });
});

/**
 * Hapus akun: cabut izin Google, lalu hapus baris users. Semua data lain ikut terhapus lewat
 * ON DELETE CASCADE (sesi, token, konten beserta file/tag/link/posting, akun posting, template). File di Drive tidak disentuh.
 */
authRoutes.delete("/akun", async (c) => {
  const db = c.get("db");
  const userId = c.get("user").id;
  const token = await db.select({ refresh: googleTokens.refreshTokenEnc }).from(googleTokens).where(eq(googleTokens.userId, userId)).get();
  if (token) {
    try {
      const key = await importEncKey(c.env.TOKEN_ENC_KEY);
      await googleClient(c.env).revokeToken(await decrypt(key, token.refresh));
    } catch (err) {
      // Token mungkin sudah dicabut dari akun Google; data tetap dihapus.
      console.error("Cabut token Google gagal", err);
    }
  }
  await db.delete(users).where(eq(users.id, userId));
  clearSessionCookie(c);
  return c.json({ ok: true });
});
