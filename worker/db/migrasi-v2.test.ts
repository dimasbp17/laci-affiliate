/**
 * Menjalankan migrasi 0000–0004 di SQLite bawaan Node (seperti D1: foreign key aktif, satu transaksi per file)
 * dengan data v1 buatan, lalu memeriksa pemetaan v1 → v2 (SPEC.md §4).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { beforeAll, describe, expect, it } from "vitest";

const DIR = join(import.meta.dirname, "../../migrations");
const jalankan = (db: DatabaseSync, file: string) => {
  db.exec("BEGIN");
  for (const stmt of readFileSync(join(DIR, file), "utf8").split("--> statement-breakpoint")) db.exec(stmt);
  db.exec("COMMIT");
};

const T1 = 1797354000; // tanggal posting (00.00 WIB)
const T2 = 1797181200;
const T3 = 1797008400;

let db: DatabaseSync;
const semua = <T>(sql: string, ...p: (string | number)[]) => db.prepare(sql).all(...p) as T[];
const satu = <T>(sql: string, ...p: (string | number)[]) => db.prepare(sql).get(...p) as T;

beforeAll(() => {
  db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  for (const f of ["0000_init.sql", "0001_produk.sql", "0002_konten.sql", "0003_template_caption.sql"]) jalankan(db, f);

  db.exec(`
    INSERT INTO users (id, google_sub, email, nama) VALUES (1, 'g1', 'a@contoh.test', 'A'), (2, 'g2', 'b@contoh.test', 'B');
    INSERT INTO akun (id, user_id, nama_akun, platform) VALUES (1, 1, '@a.tiktok', 'tiktok'), (2, 1, 'A Shopee', 'shopee_video');
    INSERT INTO produk (id, user_id, shop_id, item_id, nama, link_asli, link_affiliate, harga, kategori, catatan, created_at, updated_at) VALUES
      (10, 1, '11', '101', 'Kaos Polos', 'https://shopee.co.id/product/11/101', 'https://s.shopee.co.id/aff1', 45000, 'Fashion', 'catatan', 1000, 1000),
      (11, 1, '11', '102', 'Hoodie', 'https://shopee.co.id/product/11/102', NULL, NULL, NULL, NULL, 2000, 2000),
      (12, 1, '12', '103', 'Rak Bumbu', 'https://shopee.co.id/product/12/103', NULL, NULL, '  Rumah   Tangga ', NULL, 3000, 3000),
      (13, 2, '13', '104', 'Serum', 'https://shopee.co.id/product/13/104', NULL, NULL, NULL, NULL, 4000, 4000);
    INSERT INTO konten (id, user_id, produk_id, akun_id, gdrive_file_id, nama_file, mime_type, tipe, caption, hashtag, status, platform, tanggal_posting, created_at, updated_at) VALUES
      (1, 1, 10, 1, 'file-aaaaaaaaaa1', 'v1.mp4', 'video/mp4', 'video', 'caption lama', '#lama', 'diposting', 'tiktok', ${T1}, 1100, 1100),
      (2, 1, 10, 1, 'file-aaaaaaaaaa2', 'v2.mp4', 'video/mp4', 'video', 'caption baru', NULL, 'diposting', NULL, ${T1}, 1200, 1500),
      (3, 1, 10, NULL, 'file-aaaaaaaaaa3', 'f3.jpg', 'image/jpeg', 'foto', NULL, NULL, 'draft', NULL, NULL, 1300, 1300),
      (4, 1, 10, NULL, 'file-aaaaaaaaaa4', 'v4.mp4', 'video/mp4', 'video', NULL, NULL, 'diposting', 'instagram', ${T2}, 1400, 1400),
      (5, 1, 12, 2, 'file-aaaaaaaaaa5', 'v5.mp4', 'video/mp4', 'video', NULL, NULL, 'siap', 'shopee_video', NULL, 3100, 3100),
      (6, 2, 13, NULL, 'file-aaaaaaaaaa6', 'v6.mp4', 'video/mp4', 'video', NULL, NULL, 'diposting', NULL, ${T3}, 4100, 4100);
    INSERT INTO template_caption (user_id, nama, isi) VALUES
      (1, 'Review', 'Lagi nyobain {nama_produk} cuma {harga}! {link}'),
      (1, 'Polos', 'Tanpa placeholder');
  `);
  jalankan(db, "0004_konten_v2.sql");
});

describe("migrasi 0004 konten v2", () => {
  it("satu produk → satu konten, id & judul dipertahankan, status tertinggi", () => {
    expect(semua("SELECT id, user_id, judul, status, folder_lama, gdrive_folder_id FROM konten ORDER BY id")).toEqual([
      { id: 10, user_id: 1, judul: "Kaos Polos", status: "diposting", folder_lama: 1, gdrive_folder_id: null },
      { id: 11, user_id: 1, judul: "Hoodie", status: "draft", folder_lama: 1, gdrive_folder_id: null },
      { id: 12, user_id: 1, judul: "Rak Bumbu", status: "siap", folder_lama: 1, gdrive_folder_id: null },
      { id: 13, user_id: 2, judul: "Serum", status: "diposting", folder_lama: 1, gdrive_folder_id: null },
    ]);
  });

  it("caption & hashtag dari konten v1 terbaru yang mengisinya; updated_at = yang terbaru", () => {
    expect(satu("SELECT caption, hashtag, created_at, updated_at FROM konten WHERE id = 10")).toEqual({
      caption: "caption baru",
      hashtag: "#lama",
      created_at: 1000,
      updated_at: 1500,
    });
  });

  it("setiap konten v1 → file 'jadi' di konten produknya", () => {
    expect(semua("SELECT konten_id, gdrive_file_id, tipe, peran FROM konten_file ORDER BY gdrive_file_id")).toEqual([
      { konten_id: 10, gdrive_file_id: "file-aaaaaaaaaa1", tipe: "video", peran: "jadi" },
      { konten_id: 10, gdrive_file_id: "file-aaaaaaaaaa2", tipe: "video", peran: "jadi" },
      { konten_id: 10, gdrive_file_id: "file-aaaaaaaaaa3", tipe: "foto", peran: "jadi" },
      { konten_id: 10, gdrive_file_id: "file-aaaaaaaaaa4", tipe: "video", peran: "jadi" },
      { konten_id: 12, gdrive_file_id: "file-aaaaaaaaaa5", tipe: "video", peran: "jadi" },
      { konten_id: 13, gdrive_file_id: "file-aaaaaaaaaa6", tipe: "video", peran: "jadi" },
    ]);
  });

  it("kategori → tag ternormalisasi; tanpa kategori → tanpa tag", () => {
    expect(semua("SELECT konten_id, user_id, nama FROM konten_tag ORDER BY konten_id")).toEqual([
      { konten_id: 10, user_id: 1, nama: "fashion" },
      { konten_id: 12, user_id: 1, nama: "rumah tangga" },
    ]);
  });

  it("link produk: affiliate diutamakan, link asli & nama ikut", () => {
    expect(semua("SELECT konten_id, shop_id, item_id, link, link_asli, nama FROM link_produk ORDER BY konten_id")).toEqual([
      {
        konten_id: 10,
        shop_id: "11",
        item_id: "101",
        link: "https://s.shopee.co.id/aff1",
        link_asli: "https://shopee.co.id/product/11/101",
        nama: "Kaos Polos",
      },
      {
        konten_id: 11,
        shop_id: "11",
        item_id: "102",
        link: "https://shopee.co.id/product/11/102",
        link_asli: "https://shopee.co.id/product/11/102",
        nama: "Hoodie",
      },
      {
        konten_id: 12,
        shop_id: "12",
        item_id: "103",
        link: "https://shopee.co.id/product/12/103",
        link_asli: "https://shopee.co.id/product/12/103",
        nama: "Rak Bumbu",
      },
      {
        konten_id: 13,
        shop_id: "13",
        item_id: "104",
        link: "https://shopee.co.id/product/13/104",
        link_asli: "https://shopee.co.id/product/13/104",
        nama: "Serum",
      },
    ]);
  });

  it("posting: hanya yang diposting, platform dari akun, platform+akun+tanggal sama digabung", () => {
    expect(semua("SELECT user_id, konten_id, akun_id, platform, tanggal_posting FROM posting ORDER BY konten_id, tanggal_posting DESC")).toEqual([
      { user_id: 1, konten_id: 10, akun_id: 1, platform: "tiktok", tanggal_posting: T1 },
      { user_id: 1, konten_id: 10, akun_id: null, platform: "instagram", tanggal_posting: T2 },
      { user_id: 2, konten_id: 13, akun_id: null, platform: null, tanggal_posting: T3 },
    ]);
  });

  it("template: placeholder v1 → v2, {harga} dihapus, template lain tidak disentuh", () => {
    expect(semua("SELECT isi FROM template_caption ORDER BY id").map((r) => (r as { isi: string }).isi)).toEqual([
      "Lagi nyobain {judul} cuma ! {daftar_link}",
      "Tanpa placeholder",
    ]);
  });

  it("tabel v1 hilang, foreign key utuh, id konten baru melanjutkan id terbesar", () => {
    const tabel = semua<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table'").map((r) => r.name);
    expect(tabel).not.toContain("produk");
    expect(tabel).not.toContain("konten_v1");
    expect(tabel).toEqual(expect.arrayContaining(["konten", "konten_file", "konten_tag", "link_produk", "posting"]));
    expect(semua("PRAGMA foreign_key_check")).toEqual([]);
    db.exec("INSERT INTO konten (user_id, judul) VALUES (1, 'Baru')");
    expect(satu<{ id: number }>("SELECT max(id) AS id FROM konten").id).toBe(14);
  });

  it("hapus konten ikut menghapus file, tag, link, posting (cascade)", () => {
    db.exec("DELETE FROM konten WHERE id = 10");
    for (const t of ["konten_file", "konten_tag", "link_produk", "posting"]) {
      expect(satu<{ n: number }>(`SELECT count(*) AS n FROM ${t} WHERE konten_id = 10`).n).toBe(0);
    }
  });
});
