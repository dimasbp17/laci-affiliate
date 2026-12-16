/**
 * Data contoh, KHUSUS DATABASE LOKAL:  pnpm seed
 *
 * - Selalu `--local`; menolak jalan kalau ada argumen/ENV yang mengarah ke remote.
 * - Butuh akun: login sekali di `pnpm dev` dulu. Data contoh dipasang ke akun pertama (users.id terkecil).
 * - Menghapus lalu mengisi ulang produk akun itu. Akun, sesi, dan token Google tidak disentuh.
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

const statements = [
  "-- Dibuat oleh scripts/seed.ts — KHUSUS LOKAL",
  `DELETE FROM produk WHERE user_id = ${user.id};`,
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
];

const sqlPath = join(here, "seed.sql");
writeFileSync(sqlPath, statements.join("\n") + "\n", "utf8");
console.log(`• Mengisi ${PRODUK.length} produk contoh untuk ${user.email}…`);
wrangler(["d1", "execute", DB_NAME, "--local", `--file=${sqlPath}`]);
console.log("✔ Seed lokal selesai.");
