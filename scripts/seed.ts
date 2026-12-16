/**
 * Data contoh, KHUSUS DATABASE LOKAL:  pnpm seed
 *
 * - Selalu `--local`; menolak jalan kalau ada argumen/ENV yang mengarah ke remote.
 * - Butuh akun: login sekali di `pnpm dev` dulu. Data contoh dipasang ke akun pertama (users.id terkecil).
 * - Menghapus lalu mengisi ulang produk, konten, akun posting, dan template caption milik pengguna itu.
 *   Pengguna, sesi, dan token Google tidak disentuh. ID file Drive konten contoh palsu (thumbnail tidak muncul).
 *
 * Dijalankan langsung dengan Node (type stripping bawaan Node ≥ 23.6).
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DB_NAME = "laci-db";

const forbidden = process.argv.slice(2).filter((a) => /remote|preview|env/i.test(a));
if (forbidden.length > 0 || process.env.CLOUDFLARE_ENV || process.env.CI) {
  console.error("✖ Seed hanya untuk database lokal. Ditolak:", forbidden.join(" ") || "CI/CLOUDFLARE_ENV");
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const wranglerBin = join(here, "..", "node_modules", "wrangler", "bin", "wrangler.js");
const wrangler = (args: string[]) => execFileSync(process.execPath, [wranglerBin, ...args], { encoding: "utf8" });

console.log("• Menerapkan migrasi lokal…");
wrangler(["d1", "migrations", "apply", DB_NAME, "--local"]);

const out = wrangler(["d1", "execute", DB_NAME, "--local", "--json", "--command", "select id, email from users order by id limit 1"]);
const user = (JSON.parse(out) as { results: { id: number; email: string }[] }[])[0]?.results[0];
if (!user) {
  console.error("✖ Belum ada akun. Jalankan `pnpm dev`, login dengan Google sekali, lalu ulangi `pnpm seed`.");
  process.exit(1);
}

const lit = (v: string | number | null) => (v === null ? "NULL" : typeof v === "number" ? String(v) : `'${v.replaceAll("'", "''")}'`);
const now = Math.floor(Date.now() / 1000);
const DAY = 86_400;

// [shop_id, item_id, nama, harga, kategori, link_affiliate, catatan, umur (hari)]
const PRODUK: [string, string, string, number | null, string | null, string | null, string | null, number][] = [
  ["100001", "2000000001", "Kaos Polos Cotton Combed 30s Unisex", 45_000, "Fashion", "https://s.shopee.co.id/contoh1", null, 1],
  ["100001", "2000000002", "Hoodie Oversize Fleece Tebal", 129_000, "Fashion", null, "Warna favorit: abu", 3],
  ["100002", "2000000003", "Botol Minum 1 Liter Motivasi Anti Bocor", 35_000, "Rumah tangga", "https://s.shopee.co.id/contoh3", null, 5],
  ["100003", "2000000004", "Serum Niacinamide 10% Brightening 20ml", 59_000, "Kecantikan", null, null, 9],
  ["100003", "2000000005", "Sunscreen SPF 50 PA++++ Ringan", 72_500, "Kecantikan", "https://s.shopee.co.id/contoh5", "Sampel dari brand", 14],
  ["100004", "2000000006", "Lampu Tidur LED Sensor Gerak", 27_000, null, null, null, 21],
  ["100005", "2000000007", "Tas Selempang Kanvas Pria Wanita", 89_000, "Fashion", null, null, 40],
  ["100006", "2000000008", "Rak Bumbu Dapur Putar 2 Susun", null, "Rumah tangga", null, null, 60],
];

const AKUN: [string, string][] = [
  ["@laci.review", "tiktok"],
  ["Laci Review", "shopee_video"],
  ["@laci.id", "instagram"],
];

// [item_id produk, nama akun | null, tipe, status, umur posting (hari) | null, caption]
const KONTEN: [string, string | null, "video" | "foto", "draft" | "siap" | "diposting", number | null, string | null][] = [
  ["2000000001", "@laci.review", "video", "diposting", 0, "Kaos adem buat harian, bahannya tebal tapi tetap nyaman."],
  ["2000000001", "Laci Review", "video", "diposting", 2, "Review jujur kaos polos 45 ribuan."],
  ["2000000001", null, "foto", "draft", null, null],
  ["2000000002", "@laci.review", "video", "siap", null, "Hoodie oversize paling empuk yang pernah aku coba."],
  ["2000000003", "@laci.id", "foto", "diposting", 4, "Botol minum anti bocor, cocok buat kerja."],
  ["2000000004", "@laci.review", "video", "siap", null, "Serum niacinamide 2 minggu pemakaian."],
  ["2000000005", "Laci Review", "video", "diposting", 12, null],
];

const TEMPLATE: [string, string][] = [
  ["Review singkat", "Lagi nyobain {nama_produk}, harganya cuma {harga}! Cek di sini: {link}"],
  ["Racun", "Racun hari ini: {nama_produk} 😍\nLink di bio atau klik {link}"],
];

const statements = [
  "-- Dibuat oleh scripts/seed.ts — KHUSUS LOKAL",
  `DELETE FROM produk WHERE user_id = ${user.id};`,
  `DELETE FROM akun WHERE user_id = ${user.id};`,
  `DELETE FROM template_caption WHERE user_id = ${user.id};`,
  ...TEMPLATE.map(([nama, isi]) => `INSERT INTO template_caption (user_id, nama, isi) VALUES (${user.id}, ${lit(nama)}, ${lit(isi)});`),
  ...AKUN.map(([nama, platform]) => `INSERT INTO akun (user_id, nama_akun, platform) VALUES (${user.id}, ${lit(nama)}, ${lit(platform)});`),
  ...PRODUK.map(([shop, item, nama, harga, kategori, aff, catatan, umur]) => {
    const ts = now - umur * DAY;
    return `INSERT INTO produk (user_id, shop_id, item_id, nama, link_asli, link_affiliate, harga, kategori, catatan, created_at, updated_at) VALUES (${[
      user.id,
      lit(shop),
      lit(item),
      lit(nama),
      lit(`https://shopee.co.id/product/${shop}/${item}`),
      lit(aff),
      lit(harga),
      lit(kategori),
      lit(catatan),
      ts,
      ts,
    ].join(", ")});`;
  }),
  ...KONTEN.map(([itemId, namaAkun, tipe, status, umur, caption], i) => {
    const akunId = namaAkun ? `(SELECT id FROM akun WHERE user_id = ${user.id} AND nama_akun = ${lit(namaAkun)})` : "NULL";
    const platform = namaAkun ? `(SELECT platform FROM akun WHERE user_id = ${user.id} AND nama_akun = ${lit(namaAkun)})` : "NULL";
    // Tanggal posting = pukul 00.00 WIB (17.00 UTC hari sebelumnya).
    const tanggal = umur === null ? "NULL" : String(Math.floor((now - umur * DAY + 7 * 3600) / DAY) * DAY - 7 * 3600);
    const n = String(i + 1).padStart(4, "0");
    return `INSERT INTO konten (user_id, produk_id, akun_id, gdrive_file_id, nama_file, mime_type, tipe, caption, hashtag, status, platform, tanggal_posting) VALUES (${[
      user.id,
      `(SELECT id FROM produk WHERE user_id = ${user.id} AND item_id = ${lit(itemId)})`,
      akunId,
      lit(`seed-file-${n}-contoh`),
      lit(tipe === "video" ? `video-${n}.mp4` : `foto-${n}.jpg`),
      lit(tipe === "video" ? "video/mp4" : "image/jpeg"),
      lit(tipe),
      lit(caption),
      lit(caption ? "#racunshopee #shopeehaul" : null),
      lit(status),
      platform,
      tanggal,
    ].join(", ")});`;
  }),
];

const sqlPath = join(here, "seed.sql");
writeFileSync(sqlPath, statements.join("\n") + "\n", "utf8");
console.log(`• Mengisi ${PRODUK.length} produk, ${AKUN.length} akun, ${KONTEN.length} konten, ${TEMPLATE.length} template contoh untuk ${user.email}…`);
wrangler(["d1", "execute", DB_NAME, "--local", `--file=${sqlPath}`]);
console.log("✔ Seed lokal selesai.");
