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

const kirim = (path: string, body: unknown) =>
  app.request(
    path,
    {
      method: "POST",
      headers: { Cookie: `laci_sid=${TOKEN}`, Origin: "http://localhost", "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    env,
  );

describe("POST /api/konten", () => {
  it("konten dan tagnya tersimpan bersama", async () => {
    const res = await kirim("/api/konten", { judul: "Botol minum", tag: ["dapur", "promo"] });
    expect(res.status).toBe(201);
    const { konten } = (await res.json()) as { konten: { id: number; tag: string[] } };
    expect(konten.tag).toEqual(["dapur", "promo"]);
    expect(sqlite.prepare("SELECT count(*) n FROM konten_tag WHERE konten_id = ?").get(konten.id)).toEqual({ n: 2 });
  });
});

describe("POST /api/konten/:id/posting", () => {
  const catat = (tanggalPosting: string) => kirim("/api/konten/3/posting", { platform: "tiktok", tanggalPosting });

  // shortcut: D1 palsu di tes menjalankan request berurutan, jadi balapan dua kirim tidak bisa ditiru; yang dites hanya penggabungan.
  it("kirim ulang dengan akun, platform, tanggal sama → digabung, satu catatan", async () => {
    expect((await catat("2026-12-10")).status).toBe(201);
    const ulang = await catat("2026-12-10");
    expect(ulang.status).toBe(200);
    expect(((await ulang.json()) as { digabung: boolean }).digabung).toBe(true);
    expect(sqlite.prepare("SELECT count(*) n FROM posting WHERE konten_id = 3").get()).toEqual({ n: 1 });
    expect(sqlite.prepare("SELECT status FROM konten WHERE id = 3").get()).toEqual({ status: "diposting" });
  });

  it("tanggal beda → catatan baru", async () => {
    const res = await catat("2026-12-11");
    expect(res.status).toBe(201);
    expect(((await res.json()) as { digabung: boolean }).digabung).toBe(false);
    expect(sqlite.prepare("SELECT count(*) n FROM posting WHERE konten_id = 3").get()).toEqual({ n: 2 });
  });
});
