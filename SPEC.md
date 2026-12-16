# Laci Affiliate — Spesifikasi untuk Claude Code

Bantu saya membangun web app **Laci** (nama lengkap: "Laci Affiliate", deskripsi: "simpan & cek konten affiliate Shopee") dari nol. Baca seluruh spesifikasi ini dan `DESIGN.md` dulu, ajukan pertanyaan hanya untuk hal yang benar-benar ambigu, lalu tulis rencana kerja per fase sebelum menulis kode. Kerjakan satu fase demi satu fase, dan BERHENTI di akhir setiap fase supaya saya bisa mengecek.

Acuan: proyek saya sebelumnya, Kocek, ada di `../kocek`. Ikuti struktur folder, gaya kode, pola auth/session, dan konvensinya sedekat mungkin. Bila sesuatu di spesifikasi ini bertentangan dengan Kocek, ikuti spesifikasi ini.

Desain: semua UI WAJIB mengikuti `DESIGN.md` (kontrak desain). Urutan prioritas: SPEC.md & DESIGN.md > konvensi Kocek.

---

## 1. Tujuan

Web untuk affiliate Shopee mengelola konten video/foto promosi.

- File konten TIDAK diupload ke server kita. File tetap di Google Drive milik user; web hanya menyimpan ID file GDrive dan metadata. Upload dari web dikirim langsung dari browser ke Drive user (folder `Laci/<nama produk>`), tidak lewat server.
- Fitur kunci: saat user menempel link produk Shopee, sistem memberi tahu apakah produk itu sudah pernah dibuatkan konten (dan kapan, di akun mana).
- Alur utama: tempel link → cek duplikat → simpan produk → hubungkan video/foto dari GDrive → tandai sudah diposting → (nanti) lacak komisi.

Semua teks UI dalam Bahasa Indonesia. Format uang Rupiah, tanggal dan zona waktu Asia/Jakarta.

---

## 2. Tech stack (ikuti konvensi Kocek)

### Runtime & hosting
- Satu Cloudflare Worker melayani API sekaligus frontend. Entry: `worker/index.ts`, flag `nodejs_compat`.
- Workers Static Assets mode SPA; request `/api/*` diteruskan ke Worker lebih dulu (`run_worker_first`).
- Cloudflare D1 (SQLite), nama database `laci-db`, region APAC. Data lokal di `.wrangler/state`.
- Custom domain: `laci.dimasbp.my.id`.
- Workers Observability aktif, upload source map.
- Wrangler 4 untuk dev, deploy, migrasi D1, dan `wrangler types`.

### Backend (`worker/`)
- Hono 4 dengan `hono/csrf`, `hono/cookie`, `HTTPException`.
- Drizzle ORM (dialek SQLite/D1), skema di `worker/db/schema.ts`. Instance drizzle dibuat per request dari `c.env.DB`.
- Drizzle Kit HANYA untuk generate SQL ke `migrations/`. Migrasi dijalankan lewat `wrangler d1 migrations apply` (`--local` / `--remote`).
- Zod 4 untuk validasi semua input; skema dipakai bersama di `shared/schemas.ts`.
- Security headers seperti Kocek: `X-Robots-Tag: noindex`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store` untuk `/api/*`.

### Frontend (`src/`)
- React 19 + TypeScript.
- React Router, halaman di-lazy-load di `src/router.tsx`.
- TanStack Query 5 untuk fetching & cache.
- Tailwind CSS 4 (plugin Vite) + tw-animate-css.
- shadcn/ui (Radix, base color neutral) di `src/components/ui/`, class-variance-authority, helper `cn`.
- Lucide React, Sonner (toast), next-themes (terang/gelap), date-fns, react-day-picker.
- Font via Fontsource: Bricolage Grotesque (display/judul), Geist (teks), Geist Mono (label laci, kode produk, angka kecil).
- Desain mengikuti `DESIGN.md` (mobile-first).

### Kode bersama (`shared/`)
- `shared/schemas.ts` (zod), `shared/api-types.ts` (tipe respons API), `shared/lib/` (helper uang & tanggal), `shared/shopee.ts` (parser link). Alias import `@shared`.

### Tooling
- Vite + `@vitejs/plugin-react` + `@cloudflare/vite-plugin` (Worker ikut jalan saat `vite dev`).
- Vitest untuk `shared/**` dan `worker/lib/**`.
- pnpm.
- tsconfig dipisah: `tsconfig.app.json`, `tsconfig.worker.json`, `tsconfig.node.json`.
- `scripts/seed.ts` + `seed.sql` untuk data contoh di D1 lokal.

### Batasan D1 yang wajib dipatuhi
- Jangan pakai `db.transaction()` interaktif. Gunakan `db.batch([...])` untuk beberapa query sekaligus.
- Tanggal disimpan integer (`mode: "timestamp"`), boolean pakai `mode: "boolean"`.
- ID Shopee (`shop_id`, `item_id`) disimpan sebagai `text`.

---

## 3. Autentikasi (custom seperti Kocek, tanpa Better Auth)

- Login HANYA via Google OAuth 2.0 + PKCE. Boleh pakai library `arctic`.
  - Scope: `openid email profile https://www.googleapis.com/auth/drive.file`
  - `access_type=offline`, `prompt=consent` agar mendapat refresh token.
  - Jangan minta scope Drive yang lebih luas dari `drive.file`.
- Session seperti Kocek: token acak, disimpan di D1 dalam bentuk hash SHA-256, cookie `HttpOnly` + `Secure` (saat HTTPS).
- Cookie `state`/PKCE dan cookie session memakai `SameSite=Lax`. Strict tidak terkirim setelah redirect lintas situs dari Google.
- Refresh token Google dienkripsi AES-GCM (Web Crypto) sebelum disimpan di D1; kunci dari secret Wrangler `TOKEN_ENC_KEY`. Access token boleh disimpan sementara (terenkripsi) beserta waktu kedaluwarsanya.
- `GET /api/google/token`: mengembalikan access token Google yang masih valid (refresh otomatis bila kedaluwarsa) untuk Google Picker di frontend.
- Jika refresh gagal (izin dicabut user), tandai koneksi Google tidak valid dan minta user login ulang dengan pesan yang jelas.
- Middleware Hono: semua `/api/*` wajib login kecuali rute auth. Semua query data WAJIB difilter `user_id` dari session.
- Tabel auth: `users` (id, google_sub unik, email, nama, foto, created_at), `sessions` (id, user_id, token_hash, expires_at, created_at), `google_tokens` (user_id, refresh_token_enc, access_token_enc, access_expires_at, updated_at).
- Peran owner/staff (pola `shared/access.ts` Kocek) disiapkan strukturnya tapi belum dipakai di MVP.

---

## 4. Fitur per fase

### Fase 1 — Fondasi & login
- Scaffold project sesuai struktur di atas, `wrangler.jsonc` dengan binding D1, script `dev`, `build`, `deploy`, `db:generate`, `db:migrate:local`, `db:migrate:remote`, `seed`, `test`, `typecheck`.
- Login Google + session + `/api/google/token` sesuai bagian 3.
- Fondasi desain sesuai `DESIGN.md` bagian 12: token warna & status, font, `StatusBadge`, `ResponsiveDialog`, komponen kosong/memuat/error, halaman `/dev/ui`.
- Layout dasar: halaman login, shell aplikasi (navigasi bawah di mobile, sidebar di desktop), mode terang/gelap, halaman profil dengan tombol logout.
- Selesai bila: `pnpm typecheck` lolos, `pnpm dev` jalan, login Google berhasil secara lokal. Laporkan credentials apa saja yang harus saya isi.

### Fase 2 — Produk & cek duplikat (fitur utama)
- Tabel `produk`: id, user_id, shop_id, item_id, nama, link_asli, link_affiliate, harga (integer, Rupiah), kategori, catatan, created_at, updated_at. `UNIQUE INDEX (user_id, shop_id, item_id)`.
- `shared/shopee.ts` → `parseShopeeLink(url)` mengambil shop_id & item_id dari format:
  - `shopee.co.id/Nama-Produk-i.{shop_id}.{item_id}` (boleh ada query string)
  - `shopee.co.id/product/{shop_id}/{item_id}`
  - `shopee.co.id/{username}/{shop_id}/{item_id}`
  - Toleran terhadap `http`/`https`, `www.`, `m.`, spasi, dan parameter tambahan.
- Link pendek (`id.shp.ee`, `shp.ee`, `s.shopee.co.id`) di-resolve di Worker (`worker/lib/resolve-link.ts`): `fetch` dengan `redirect: "manual"`, ikuti header `Location` maksimal 5 kali sampai dapat URL `shopee.co.id`, lalu parse. Timeout per request, hanya izinkan host Shopee (cegah SSRF), error yang jelas bila gagal.
- Unit test Vitest untuk `parseShopeeLink` (banyak contoh format valid & tidak valid) dan untuk resolver (fetch di-mock).
- `POST /api/produk/cek`: menerima satu atau BANYAK link (dipisah baris baru, maks 50). Untuk tiap link kembalikan `status: "baru" | "sudah_ada" | "tidak_valid"`, plus data produk dan ringkasan riwayat konten (jumlah konten, terakhir diposting, akun) bila sudah ada. Link duplikat dalam satu input digabung.
- UI halaman "Cek Link": textarea "Tempel link Shopee" → tombol Cek → daftar hasil dengan badge (hijau = baru, kuning/amber = sudah pernah + tanggal & jumlah konten, merah = tidak valid). Produk baru bisa langsung disimpan (nama, harga, kategori, link affiliate diisi manual; bisa simpan banyak sekaligus).
- Status "sudah ada" TIDAK memblokir; user tetap bisa membuka produk itu dan menambah konten baru.
- CRUD produk: daftar, detail, edit, hapus (konfirmasi; ikut menghapus data konten di DB, bukan file di Drive).

### Fase 3 — Konten dari Google Drive
- Tabel `akun`: id, user_id, nama_akun, platform (`shopee_video | tiktok | instagram | facebook`), created_at. CRUD akun di halaman pengaturan.
- Tabel `konten`: id, user_id, produk_id, akun_id (nullable), gdrive_file_id, nama_file, mime_type, tipe (`video | foto`), caption, hashtag, status (`draft | siap | diposting`), platform, tanggal_posting, created_at, updated_at.
- Di detail produk: tombol "Tambah dari Google Drive" yang membuka Google Picker (access token dari `/api/google/token`, API key dari env publik, filter video & gambar, multi-select). Simpan file ID & metadata ke `konten`.
- Di detail produk juga ada tombol "Upload video/foto": browser meng-upload langsung ke Google Drive user (upload resumable per potongan, ada progress, bisa melanjutkan setelah sinyal putus) ke folder `Laci/<nama produk>` yang dibuat otomatis (`POST /api/produk/:id/folder`), lalu file ID disimpan ke `konten`. Scope tetap `drive.file`.
- Thumbnail: `thumbnailLink` dari Drive API berumur pendek, JANGAN disimpan permanen. Endpoint `GET /api/konten/:id/thumbnail` mengambil thumbnail via Drive API (`files.get?fields=thumbnailLink`) memakai token user lalu mem-proxy gambarnya, dengan cache singkat (`private, max-age=300`). Fallback ikon bila tidak ada thumbnail.
- Grid konten menampilkan thumbnail; video baru diputar (embed preview GDrive) saat diklik, dalam dialog.
- Ubah status konten, pilih akun & platform, isi tanggal posting (date picker). Saat status diubah ke "diposting" dan tanggal kosong, isi otomatis hari ini.
- Tombol salin caption + hashtag sekali klik (toast "Disalin").
- Tangani error Google API dengan pesan ramah: file dihapus/dipindah, akses dicabut, kuota habis.

### Fase 4 — Dashboard, filter & template
- Halaman daftar produk: pencarian nama, filter kategori, filter "belum ada konten" / "ada konten belum diposting" / "sudah diposting", urutkan terbaru.
- Dashboard: jumlah produk, konten per status, konten diposting minggu ini & bulan ini, perbandingan dengan minggu/bulan lalu, heatmap posting 5–6 minggu + streak + hari paling aktif, antrian konten "siap" yang belum diposting (lihat DESIGN.md §7).
- Tabel `template_caption`: id, user_id, nama, isi. Placeholder `{nama_produk}`, `{harga}`, `{link}`. Saat mengisi caption konten, user bisa pilih template dan placeholder terisi otomatis.

### Fase 5 — PWA
- `manifest.webmanifest`, ikon (192, 512, maskable, apple-touch; script `scripts/icons.ts` seperti Kocek), `public/sw.js`.
- Cache: `/assets` cache-first, navigasi network-first dengan salinan terakhir saat offline, `/api` tidak pernah di-cache. `_headers` immutable untuk `/assets/*`.

### Fase 6 (NANTI, jangan dikerjakan sekarang) — Import komisi
- Import CSV laporan Shopee Affiliate → tabel `komisi` (produk_id, tanggal, klik, pesanan, komisi), dicocokkan ke produk via item_id, lalu laporan konten/produk yang paling menghasilkan. Cukup pastikan struktur kode mudah ditambah fitur ini.

---

## 5. Kualitas & dokumentasi

- Validasi input semua endpoint dengan zod; respons error konsisten `{ error: { code, message } }`.
- Tidak ada secret di kode. Buat `.dev.vars.example` berisi: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `TOKEN_ENC_KEY`, `APP_URL`, serta variabel publik untuk frontend `VITE_GOOGLE_API_KEY`, `VITE_GOOGLE_APP_ID` (project number, untuk Picker).
- Seed data contoh (beberapa produk, akun, konten dengan file ID palsu) untuk D1 lokal.
- README berisi langkah setup:
  1. Project di Google Cloud Console: aktifkan Google Drive API & Google Picker API, OAuth consent screen, OAuth Client ID (Web) dengan redirect URI lokal & produksi, API key yang dibatasi ke Picker API dan domain aplikasi.
  2. Membuat database D1, menjalankan migrasi lokal & remote.
  3. Mengisi `.dev.vars` dan `wrangler secret put` untuk produksi.
  4. Menjalankan lokal, seed, test, dan deploy.
- Tulis `CLAUDE.md` berisi ringkasan arsitektur, struktur folder, perintah penting, aturan D1 di atas, dan rujukan bahwa semua UI wajib mengikuti `DESIGN.md`.

---

## 6. Cara kerja

1. Baca spesifikasi ini, `DESIGN.md`, dan proyek Kocek di `../kocek`. Tanyakan yang benar-benar ambigu, lalu tulis rencana per fase.
2. Kerjakan Fase 1. Jalankan typecheck dan test, pastikan `pnpm dev` jalan, lalu berhenti dan laporkan apa yang perlu saya isi.
3. Lanjut ke fase berikutnya hanya setelah saya konfirmasi. Di akhir setiap fase: typecheck & test harus lolos, migrasi baru sudah dibuat, dan beri ringkasan singkat apa yang berubah serta cara mengetesnya.
