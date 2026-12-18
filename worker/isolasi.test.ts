/// <reference path="../worker-configuration.d.ts" />
/** Pengguna B tidak boleh melihat atau menghapus konten pengguna A. Aplikasi Hono asli di atas D1 palsu (test-d1.ts). */
import { beforeAll, describe, expect, it } from "vitest";
import app from "./index";
import { sha256Hex } from "./lib/crypto";
import { buatD1 } from "./test-d1";

const { sqlite, DB } = buatD1();

const TOKEN_B = "token-sesi-pengguna-b";
const sebagaiB = (path: string, method = "GET") => app.request(path, { method, headers: { Cookie: `laci_sid=${TOKEN_B}`, Origin: "http://localhost" } }, { DB });

beforeAll(async () => {
  sqlite.exec(`
    INSERT INTO users (id, google_sub, email, nama) VALUES (1, 'g1', 'a@contoh.test', 'A'), (2, 'g2', 'b@contoh.test', 'B');
    INSERT INTO konten (id, user_id, judul) VALUES (1, 1, 'Konten A');
    INSERT INTO konten (id, user_id, judul) VALUES (2, 2, 'Kaos polos'), (3, 2, 'Rak bumbu');
  `);
  sqlite
    .prepare("INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (2, ?, ?)")
    .run(await sha256Hex(TOKEN_B), Math.floor(Date.now() / 1000) + 86400 * 30);
});

describe("isolasi data antar pengguna", () => {
  it("B tidak melihat konten A di daftar", async () => {
    const res = await sebagaiB("/api/konten");
    expect(res.status).toBe(200);
    const body = (await res.json()) as { konten: { id: number }[]; total: number; totalSemua: number };
    expect(body.konten.map((k) => k.id).sort()).toEqual([2, 3]);
    expect(body).toMatchObject({ total: 2, totalSemua: 2 });
  });

  it("filter cari: total = yang cocok, totalSemua = semua konten milik sendiri", async () => {
    const body = await (await sebagaiB("/api/konten?cari=kaos")).json();
    expect(body).toMatchObject({ konten: [{ id: 2 }], total: 1, totalSemua: 2 });
  });

  it("B mendapat 404 saat membuka konten A", async () => {
    expect((await sebagaiB("/api/konten/1")).status).toBe(404);
  });

  it("B tidak bisa menghapus konten A", async () => {
    expect((await sebagaiB("/api/konten/1", "DELETE")).status).toBe(404);
    expect(sqlite.prepare("SELECT count(*) AS n FROM konten WHERE id = 1").get()).toEqual({ n: 1 });
  });
});
