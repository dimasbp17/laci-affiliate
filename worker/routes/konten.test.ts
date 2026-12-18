/// <reference path="../../worker-configuration.d.ts" />
/** Ubah judul konten → nama folder Drive ikut diganti (atau sengaja tidak). Drive API dipalsukan lewat fetch. */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import app from "../index";
import { sha256Hex } from "../lib/crypto";
import { encryptGoogleTokens } from "../lib/google";
import { buatD1 } from "../test-d1";

const { sqlite, DB } = buatD1();
const env = {
  DB,
  TOKEN_ENC_KEY: btoa(String.fromCharCode(...new Uint8Array(32).fill(7))),
  GOOGLE_CLIENT_ID: "id",
  GOOGLE_CLIENT_SECRET: "rahasia",
  APP_URL: "http://localhost",
};
const TOKEN = "token-sesi";
// 1 Des 2026 WIB → folder "2026-12 <judul>"
const DIBUAT = 1796058000;

beforeAll(async () => {
  sqlite.exec("INSERT INTO users (id, google_sub, email, nama) VALUES (1, 'g1', 'a@contoh.test', 'A')");
  sqlite.prepare("INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (1, ?, ?)").run(await sha256Hex(TOKEN), DIBUAT + 86400 * 400);
  const t = await encryptGoogleTokens(env, { refreshToken: "r", accessToken: "akses", accessExpiresAt: new Date(Date.now() + 3600_000) });
  sqlite
    .prepare("INSERT INTO google_tokens (user_id, refresh_token_enc, access_token_enc, access_expires_at) VALUES (1, ?, ?, ?)")
    .run(t.refreshTokenEnc, t.accessTokenEnc, Math.floor(t.accessExpiresAt.getTime() / 1000));
  sqlite.exec(`
    INSERT INTO konten (id, user_id, judul, gdrive_folder_id, folder_lama, created_at) VALUES
      (1, 1, 'Lampu tidur', 'folder-baru', 0, ${DIBUAT}),
      (2, 1, 'Kaos polos', 'folder-v1', 1, ${DIBUAT}),
      (3, 1, 'Rak bumbu', NULL, 0, ${DIBUAT});
  `);
});
afterEach(() => vi.unstubAllGlobals());

const ubah = (id: number, judul: string) =>
  app.request(
    `/api/konten/${id}`,
    {
      method: "PUT",
      headers: { Cookie: `laci_sid=${TOKEN}`, Origin: "http://localhost", "Content-Type": "application/json" },
      body: JSON.stringify({ judul, status: "draft", caption: null, hashtag: null, tag: [] }),
    },
    env,
  );

function palsukanDrive(status = 200) {
  const f = vi.fn(async () => new Response(JSON.stringify(status === 200 ? { id: "x" } : { error: {} }), { status }));
  vi.stubGlobal("fetch", f);
  return f;
}

describe("PUT /api/konten/:id ganti nama folder Drive", () => {
  it("judul berubah → folder diganti namanya", async () => {
    const f = palsukanDrive();
    const res = await ubah(1, "Lampu tidur LED");
    expect(await res.json()).toMatchObject({ konten: { judul: "Lampu tidur LED" }, folder: "diganti" });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/files/folder-baru?");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body as string)).toEqual({ name: "2026-12 Lampu tidur LED" });
  });

  it("judul sama → Drive tidak dipanggil", async () => {
    const f = palsukanDrive();
    expect(((await (await ubah(1, "Lampu tidur LED")).json()) as { folder?: string }).folder).toBeUndefined();
    expect(f).not.toHaveBeenCalled();
  });

  it("folder bersama v1 dan konten tanpa folder tidak disentuh", async () => {
    const f = palsukanDrive();
    await ubah(2, "Kaos oversize");
    await ubah(3, "Rak bumbu dapur");
    expect(f).not.toHaveBeenCalled();
  });

  it("Drive gagal → judul tetap tersimpan, dilaporkan gagal", async () => {
    palsukanDrive(500);
    const res = await ubah(1, "Lampu meja");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ konten: { judul: "Lampu meja" }, folder: "gagal" });
  });

  it("folder sudah dihapus dari Drive → tidak dilaporkan gagal", async () => {
    palsukanDrive(404);
    expect(((await (await ubah(1, "Lampu baca")).json()) as { folder?: string }).folder).toBeUndefined();
  });
});
