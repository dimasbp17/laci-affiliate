/**
 * Data contoh, KHUSUS DATABASE LOKAL:  pnpm seed
 *
 * - Selalu `--local`; menolak jalan kalau ada argumen/ENV yang mengarah ke remote.
 * - Butuh akun: login sekali di `pnpm dev` dulu. Data contoh dipasang ke akun pertama (users.id terkecil).
 * - Menghapus lalu mengisi ulang konten (beserta file, tag, link, posting), akun posting, dan template caption milik pengguna itu.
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

const AKUN: [string, string][] = [
  ["@laci.review", "tiktok"],
  ["Laci Review", "shopee_video"],
  ["@laci.id", "instagram"],
];

type Contoh = {
  judul: string;
  tag: string[];
  status: "draft" | "siap" | "diposting";
  umur: number;
  caption?: string;
  /** [tipe, peran] */
  file: ["video" | "foto", "jadi" | "mentah"][];
  /** [shop_id, item_id, nama | null] */
  link: [string, string, string | null][];
  /** [nama akun, umur posting (hari)] — wajib ada kalau status diposting */
  posting: [string, number][];
};

// Satu video boleh menempel banyak produk dari toko berbeda; produk yang sama boleh dipakai di beberapa video.
const KONTEN: Contoh[] = [
  {
    judul: "OOTD kaos polos 3 warna",
    tag: ["fashion", "kaos"],
    status: "diposting",
    umur: 3,
    caption: "Kaos adem buat harian, bahannya tebal tapi tetap nyaman.",
    file: [["video", "jadi"], ["video", "mentah"], ["video", "mentah"]],
    link: [
      ["100001", "2000000001", "Kaos Polos Cotton Combed 30s"],
      ["100005", "2000000007", "Tas Selempang Kanvas"],
    ],
    posting: [["@laci.review", 0], ["Laci Review", 2]],
  },
  {
    judul: "Hoodie oversize paling empuk",
    tag: ["fashion"],
    status: "siap",
    umur: 4,
    caption: "Hoodie oversize paling empuk yang pernah aku coba.",
    file: [["video", "jadi"]],
    link: [],
    posting: [],
  },
  {
    judul: "Dapur rapi di bawah 100 ribu",
    tag: ["rumah tangga", "dapur"],
    status: "diposting",
    umur: 6,
    caption: "Rak bumbu putar + botol minum anti bocor, dapur langsung rapi.",
    file: [["video", "jadi"], ["foto", "mentah"]],
    link: [
      ["100006", "2000000008", "Rak Bumbu Putar 2 Susun"],
      ["100002", "2000000003", null],
    ],
    posting: [["@laci.id", 4]],
  },
  {
    judul: "Skincare pagi 5 menit",
    tag: ["kecantikan"],
    status: "siap",
    umur: 10,
    file: [["video", "jadi"]],
    link: [
      ["100003", "2000000004", "Serum Niacinamide 10%"],
      ["100003", "2000000005", "Sunscreen SPF 50"],
    ],
    posting: [],
  },
  {
    judul: "Sunscreen ringan buat outdoor",
    tag: ["kecantikan"],
    status: "diposting",
    umur: 15,
    file: [["video", "jadi"]],
    link: [["100003", "2000000005", "Sunscreen SPF 50"]],
    posting: [["Laci Review", 12]],
  },
  {
    judul: "Lampu tidur sensor gerak",
    tag: ["rumah tangga", "lampu"],
    status: "draft",
    umur: 1,
    file: [["video", "mentah"], ["foto", "mentah"]],
    link: [],
    posting: [],
  },
  { judul: "Ide konten tas kanvas", tag: [], status: "draft", umur: 0, file: [], link: [], posting: [] },
];

const TEMPLATE: [string, string][] = [
  ["Review singkat", "{judul}! Cek produknya di sini:\n{daftar_link}\n{tag}"],
  ["Racun", "Racun hari ini: {judul} 😍\nLink di keranjang kuning ya\n{tag}"],
];

const uid = user.id;
const idKonten = (judul: string) => `(SELECT id FROM konten WHERE user_id = ${uid} AND judul = ${lit(judul)})`;
const idAkun = (nama: string) => `(SELECT id FROM akun WHERE user_id = ${uid} AND nama_akun = ${lit(nama)})`;
// Tanggal posting = pukul 00.00 WIB (17.00 UTC hari sebelumnya).
const tanggalWib = (umur: number) => Math.floor((now - umur * DAY + 7 * 3600) / DAY) * DAY - 7 * 3600;
let nFile = 0;

const statements = [
  "-- Dibuat oleh scripts/seed.ts — KHUSUS LOKAL",
  `DELETE FROM konten WHERE user_id = ${uid};`,
  `DELETE FROM akun WHERE user_id = ${uid};`,
  `DELETE FROM template_caption WHERE user_id = ${uid};`,
  ...TEMPLATE.map(([nama, isi]) => `INSERT INTO template_caption (user_id, nama, isi) VALUES (${uid}, ${lit(nama)}, ${lit(isi)});`),
  ...AKUN.map(([nama, platform]) => `INSERT INTO akun (user_id, nama_akun, platform) VALUES (${uid}, ${lit(nama)}, ${lit(platform)});`),
  ...KONTEN.flatMap((k) => {
    const ts = now - k.umur * DAY;
    const id = idKonten(k.judul);
    return [
      `INSERT INTO konten (user_id, judul, status, caption, hashtag, created_at, updated_at) VALUES (${[
        uid,
        lit(k.judul),
        lit(k.status),
        lit(k.caption ?? null),
        lit(k.caption ? "#racunshopee #shopeehaul" : null),
        ts,
        ts,
      ].join(", ")});`,
      ...k.tag.map((t) => `INSERT INTO konten_tag (konten_id, user_id, nama) VALUES (${id}, ${uid}, ${lit(t)});`),
      ...k.file.map(([tipe, peran]) => {
        const n = String(++nFile).padStart(4, "0");
        const nama = tipe === "video" ? `video-${n}.mp4` : `foto-${n}.jpg`;
        const mime = tipe === "video" ? "video/mp4" : "image/jpeg";
        return `INSERT INTO konten_file (user_id, konten_id, gdrive_file_id, nama_file, mime_type, tipe, peran) VALUES (${uid}, ${id}, ${lit(`seed-file-${n}-contoh`)}, ${lit(nama)}, ${lit(mime)}, ${lit(tipe)}, ${lit(peran)});`;
      }),
      ...k.link.map(([shop, item, nama]) => {
        const asli = `https://shopee.co.id/product/${shop}/${item}`;
        return `INSERT INTO link_produk (user_id, konten_id, shop_id, item_id, link, link_asli, nama) VALUES (${uid}, ${id}, ${lit(shop)}, ${lit(item)}, ${lit(asli)}, ${lit(asli)}, ${lit(nama)});`;
      }),
      ...k.posting.map(
        ([akun, umur]) =>
          `INSERT INTO posting (user_id, konten_id, akun_id, platform, tanggal_posting) VALUES (${uid}, ${id}, ${idAkun(akun)}, (SELECT platform FROM akun WHERE id = ${idAkun(akun)}), ${tanggalWib(umur)});`,
      ),
    ];
  }),
];

const sqlPath = join(here, "seed.sql");
writeFileSync(sqlPath, statements.join("\n") + "\n", "utf8");
console.log(`• Mengisi ${KONTEN.length} konten, ${AKUN.length} akun, ${TEMPLATE.length} template contoh untuk ${user.email}…`);
wrangler(["d1", "execute", DB_NAME, "--local", `--file=${sqlPath}`]);
console.log("✔ Seed lokal selesai.");
