# Laci Affiliate — Spesifikasi untuk Claude Code

Bantu saya membangun web app **Laci** (nama lengkap: "Laci Affiliate", deskripsi: "arsip konten affiliate Shopee di Google Drive kamu") dari nol. Baca seluruh spesifikasi ini dan `DESIGN.md` dulu, ajukan pertanyaan hanya untuk hal yang benar-benar ambigu, lalu tulis rencana kerja per fase sebelum menulis kode. Kerjakan satu fase demi satu fase, dan BERHENTI di akhir setiap fase supaya saya bisa mengecek.

Acuan: proyek saya sebelumnya, Kocek, ada di `../kocek`. Ikuti struktur folder, gaya kode, pola auth/session, dan konvensinya sedekat mungkin. Bila sesuatu di spesifikasi ini bertentangan dengan Kocek, ikuti spesifikasi ini.

Desain: semua UI WAJIB mengikuti `DESIGN.md` (kontrak desain). Urutan prioritas: SPEC.md & DESIGN.md > konvensi Kocek.

---

## 1. Tujuan

Web untuk affiliate Shopee **mengorganisasi konten video/foto** promosi, dengan file tersimpan di Google Drive milik user.

- File konten TIDAK diupload ke server kita. File tetap di Google Drive milik user; web hanya menyimpan ID file/folder Drive dan metadata. Upload dari web dikirim langsung dari browser ke Drive user, tidak lewat server.
- **Konten (satu video/postingan) adalah pusat aplikasi.** Alur kerja nyata affiliate: buat video dulu → upload ke Shopee Video → di sana menempel satu atau beberapa produk (sering dari toko berbeda) → isi caption → posting. Link produk baru ada di akhir, dan satu barang bisa punya banyak link dari banyak toko.
- Alur utama: buat konten → upload video/foto ke Drive → tandai siap posting → posting di aplikasi (di luar Laci) → tandai diposting + catat link produk yang ditempel → (nanti) lacak komisi.
- Link produk adalah **catatan di konten**, bukan entitas utama. Pengelompokan cukup lewat judul dan tag (mis. `lampu`). Tidak ada entitas "produk" terpisah (keputusan 17 Des 2026, pilihan B).
- Cari link tetap ada sebagai fitur pencarian sekunder: tempel link Shopee → video mana saja yang pernah menempel link itu.

Semua teks UI dalam Bahasa Indonesia. Tanggal dan zona waktu Asia/Jakarta.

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
- Font via Fontsource: Archivo (display/judul), Geist (teks), Geist Mono (label laci, kode produk, angka kecil).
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

### Riwayat v1 (Fase 1–5, SUDAH SELESAI)

Model v1 berpusat pada produk: 1 produk = 1 link Shopee (`UNIQUE (user_id, shop_id, item_id)`), alur tempel link → cek duplikat → simpan produk → konten (1 konten = 1 file Drive) di folder `Laci/<nama produk>`.

- **Tetap dipakai di v2:** Fase 1 (fondasi, login Google, session, `/api/google/token`), parser & resolver link Shopee (`shared/shopee.ts`, `worker/lib/resolve-link.ts`, termasuk proteksi SSRF), upload resumable ke Drive, Google Picker, proxy thumbnail, pemetaan error Drive, tabel `akun`, heatmap/streak dashboard, Fase 5 (PWA).
- **Diganti di v2:** tabel `produk`, `konten.produk_id`, halaman Cek link & Produk sebagai alur utama, folder Drive per produk, placeholder template `{nama_produk}`/`{harga}`/`{link}`.

### Model data v2

| Tabel | Kolom | Catatan |
|---|---|---|
| `konten` | id, user_id, judul, status (`draft \| siap \| diposting`), caption, hashtag, gdrive_folder_id (nullable), created_at, updated_at | Satu video/postingan. Status `diposting` diset otomatis saat posting pertama dicatat. |
| `konten_file` | id, user_id, konten_id, gdrive_file_id, nama_file, mime_type, tipe (`video \| foto`), peran (`jadi \| mentah`), created_at | `UNIQUE (konten_id, gdrive_file_id)`. Satu konten: biasanya 1 file jadi + beberapa mentah. |
| `konten_tag` | konten_id, user_id, nama | `UNIQUE (konten_id, nama)`. Huruf kecil, dipangkas, maks 30 karakter, maks 10 tag per konten. |
| `link_produk` | id, user_id, konten_id, shop_id, item_id, link (yang ditempel user, mis. link affiliate), link_asli (hasil parse), nama (nullable), created_at | `UNIQUE (konten_id, shop_id, item_id)`. Index `(user_id, item_id)` untuk pencarian. |
| `posting` | id, user_id, konten_id, akun_id (nullable), platform, tanggal_posting, komisi (integer Rupiah, nullable), created_at | Satu konten boleh diposting ke beberapa platform/akun. Komisi diisi manual per posting (`PATCH /api/konten/:id/posting/:postingId`), null = belum diisi; total konten = jumlah komisi posting-nya. |
| `akun`, `template_caption` | tetap | Placeholder template baru: `{judul}`, `{tag}` (dipisah spasi, diawali `#`), `{daftar_link}` (link produk yang sudah tercatat, satu per baris). |

Semua query tetap WAJIB difilter `user_id`. Hapus konten ikut menghapus file/tag/link/posting di DB. File di Drive tidak disentuh, kecuali pengguna memilih "pindahkan juga ke sampah Google Drive" di dialog hapus: file konten dipindah ke Sampah Drive (masih bisa dipulihkan 30 hari), file yang juga dipakai konten lain dilewati, folder konten ikut hanya kalau miliknya sendiri (bukan folder hasil migrasi) dan tidak ada file yang dilewati. Gagal di Drive tidak membatalkan penghapusan, hanya dilaporkan. Lepas satu file dari konten punya pilihan yang sama (konfirmasi di dialog file, kotak centang "pindahkan juga ke sampah Google Drive"; dilewati kalau file dipakai konten lain; "Urungkan" hanya kalau file tidak dibuang).

**Folder Drive:** `Laci/<YYYY-MM> <judul>/` (subfolder `mentah/` hanya ada di data lama). ID folder disimpan di `konten.gdrive_folder_id`, jadi mengganti judul tidak memecah folder (folder di Drive tidak ikut di-rename). Konten hasil migrasi v1 memakai folder lama `Laci/<nama produk>` yang dicari sekali lalu ID-nya disimpan.

### Migrasi data v1 → v2 (satu migrasi SQL)

- Setiap produk → satu `konten`: judul = nama produk, tag = kategori (bila ada), status = status tertinggi dari konten v1-nya (`diposting` > `siap` > `draft`), caption/hashtag dari konten v1 terbaru.
- Setiap konten v1 (1 file) → `konten_file` dengan peran `jadi`.
- Setiap konten v1 berstatus diposting → `posting` (platform, akun, tanggal), digabung bila platform+akun+tanggal sama.
- Link produk → `link_produk` (link = link_affiliate bila ada, selain itu link_asli).
- Produk tanpa konten → konten `draft` tanpa file, dengan link produknya.
- Template: `{nama_produk}` → `{judul}`, `{link}` → `{daftar_link}`, `{harga}` dihapus.
- Tabel `produk` dan kolom lama dihapus di migrasi yang sama. Jalankan dan cek dulu di D1 lokal (`pnpm seed` lalu migrasi) sebelum `db:migrate:remote`.

### Fase V2-1 — Model data, migrasi & API
- Schema Drizzle + migrasi SQL (termasuk migrasi data di atas).
- API:
  - `GET /api/konten` (paginasi 20; filter `cari` judul, `tag`, `status`, `platform`, `akun`, rentang tanggal posting), `POST /api/konten` (judul, tag), `GET/PUT/DELETE /api/konten/:id`.
  - `POST /api/konten/:id/folder` (buat/ambil folder Drive, `?peran=mentah` untuk subfolder), `POST /api/konten/:id/file`, `PATCH/DELETE /api/konten/:id/file/:fileId` (ubah peran / lepas).
  - `POST /api/konten/:id/link` (banyak link sekaligus, dipisah baris baru, maks 50; di-parse & di-resolve seperti v1; link tidak valid dikembalikan dengan alasannya, yang valid disimpan; duplikat dalam konten dilewati), `DELETE /api/konten/:id/link/:linkId`.
  - `POST /api/konten/:id/posting` (akun/platform/tanggal, opsional sekaligus tempel link), `DELETE /api/konten/:id/posting/:postingId`.
  - `POST /api/cari-link` (banyak link): per link, daftar konten yang menempel link itu (judul, status, tanggal posting terakhir) atau "belum pernah dipakai".
  - `GET /api/tag` (tag yang pernah dipakai, untuk saran & filter). `GET /api/dashboard` disesuaikan; juga mengembalikan `komisi` (bulan ini, bulan lalu sampai tanggal yang sama, total, jumlah posting terisi; dikelompokkan menurut tanggal posting) dan `palingCuan` (5 konten dengan total komisi tertinggi, > 0).
- Thumbnail: `GET /api/konten-file/:id/thumbnail` (pola v1). Konten memakai thumbnail file `jadi` pertama, atau file pertama bila belum ada yang jadi.
- Unit test: parser tag & placeholder template, penggabungan posting, dan migrasi data (dijalankan pada seed lokal, hasil dicocokkan jumlahnya).

### Fase V2-2 — UI konten
- Navigasi: Beranda · Konten · **Buat konten** · Cari link · Pengaturan. Di HP, tombol tengah bulat = Buat konten.
- **Buat konten** (`/konten/baru`): judul + tag + pilih file (opsional, bisa langsung banyak). Simpan → konten dibuat → pindah ke detail dan upload file yang dipilih langsung berjalan di sana.
- **Detail konten** (`/konten/:id`):
  1. Kartu konten: judul, tag, status (ubah langsung), tanggal dibuat.
  2. File: satu grid file, Upload video/foto, Tambah dari Drive, lepas file. Pembedaan file jadi/bahan mentah dihapus dari UI (17 Des 2026): semua file yang diupload dianggap file jadi. Kolom `peran` dan API-nya dibiarkan untuk data lama; file `mentah` lama tampil di daftar yang sama.
  3. Caption & hashtag: template, salin sekali klik.
  4. Link produk: tempel banyak link; tiap link tampil dengan kode toko/produk, tombol salin, dan keterangan "juga dipakai di N video lain" (tautan ke pencarian). Boleh kosong.
  5. Posting: riwayat (platform, akun, tanggal, komisi per posting: "Isi komisi" atau nominalnya → dialog Rupiah, total di kepala kartu); tombol **Tambah posting** → dialog "Catat posting": akun + tanggal (default hari ini) + kolom tempel link produk. Dialog yang sama dibuka dari langkah **Diposting** di alur status kartu 1 (Draft → Siap posting → Diposting), jadi status dan posting diatur dari satu tempat.
  6. Hapus konten.
- **Daftar konten** (`/konten`): pilihan tabel/kartu (default tabel, diingat per browser), cari judul, filter status/tag/platform/akun/tanggal, paginasi server.
- **Cari link** (`/cari`): tempel satu/banyak link → hasil per link.
- Halaman Produk & Cek link v1 dihapus; `/produk`, `/produk/:id`, `/cek-link` dialihkan ke `/konten` atau `/cari`.

### Fase V2-3 — Beranda, pengaturan & dokumen
- Beranda: panel tint "Buat konten" (pengganti panel cek link), antrian konten siap, draft terbaru, ringkasan (konten per status, diposting minggu/bulan ini vs sebelumnya), konsistensi (heatmap & streak dari tabel `posting`).
- Pengaturan: angka profil = konten, diposting, streak. Template caption dengan placeholder baru.
- DESIGN.md, CLAUDE.md, buku panduan (`docs/panduan.html` → `pnpm panduan`) diperbarui.

### Fase V2-4 — Landing page
- Posisi baru: arsip & organisasi konten affiliate dengan penyimpanan di Google Drive milik user. Tagline, demo interaktif, dan seksi Cara kerja ditulis ulang mengikuti alur v2. Tetap mengikuti DESIGN.md (pengecualian blob hero tetap berlaku).

### Keputusan yang perlu dikonfirmasi sebelum V2-1
- File mentah dicatat di Laci? Diputuskan tidak: semua file dianggap file jadi (lihat seksi File).
- Satu konten diposting ke beberapa platform/akun (tabel `posting`)? Default: ya.
- Nama link produk opsional (Laci tidak mengambil data dari Shopee). Default: opsional.

### Fase A (RENCANA, belum dikerjakan) — Admin
Admin = pengelola Laci, bukan pengguna dengan hak lebih atas data orang lain. Admin mengurus akun dan melihat angka, **tidak pernah melihat isi** (judul, caption, tag, link, file). File Drive memang tidak bisa dijangkau: token `drive.file` milik masing-masing pengguna. Dikerjakan kalau pengguna sudah puluhan; sebelum itu cukup dashboard Cloudflare + `wrangler d1 execute`.

**Siapa admin.** Secret `ADMIN_EMAILS` (dipisah koma). Middleware `wajibAdmin` di `/api/admin/*` mencocokkan email sesi dengan daftar itu; selain admin dapat 404 (bukan 403, supaya rute admin tidak ketahuan). Kolom `users.role` (owner/staff) tidak dipakai: itu untuk tim penjual, bukan admin situs. `Me` mendapat `admin: boolean` supaya menu Admin hanya muncul untuk admin.

**Skema.** Satu kolom baru `users.nonaktif_at` (timestamp, null = aktif). Tidak ada tabel log admin di versi pertama.

**Fitur versi pertama (satu halaman `/admin`, lazy):**
1. Angka gabungan: total pengguna, pendaftar baru 7/30 hari, pengguna aktif 7/30 hari, total konten, total posting, jumlah pengguna yang koneksi Google-nya putus (tidak punya baris `google_tokens`). Satu `db.batch` berisi query `count`.
2. Daftar pengguna (paginasi, cari email): nama, email, tanggal daftar, terakhir aktif, jumlah konten, status Google (tersambung/putus), status akun. Terakhir aktif diperkirakan dari `max(sessions.created_at, konten.updated_at, posting.created_at)`, tanpa menulis ke D1 di setiap request.
3. Aksi per pengguna:
   - **Nonaktifkan / aktifkan lagi.** Nonaktif → semua sesinya dihapus, login berikutnya ditolak di callback dengan pesan yang menyebut email kontak. Data tidak disentuh.
   - **Keluarkan dari semua sesi** (hapus baris `sessions`).
   - **Hapus akun** atas permintaan pengguna (lewat email kontak). Memakai logika yang sama dengan Hapus akun di Pengaturan: tidak menyentuh Drive. Wajib konfirmasi dengan mengetik email pengguna.
   - Admin tidak bisa menonaktifkan atau menghapus dirinya sendiri.

**Tidak dikerjakan:** melihat isi konten pengguna, masuk sebagai pengguna lain, banner pengumuman, metrik batas Cloudflare di dalam aplikasi (sudah ada di dashboard Cloudflare), grafik. Banner dan grafik bisa jadi fase berikutnya kalau dibutuhkan.

**Tes wajib:** non-admin dan pengguna tanpa sesi dapat 404 di semua `/api/admin/*`; pengguna nonaktif tidak bisa login dan sesinya habis; respons admin tidak memuat judul, caption, tag, atau link (tambahkan ke `worker/isolasi.test.ts`).

**Dokumen yang ikut berubah:** /privasi (sebut bahwa pengelola bisa melihat email, tanggal daftar, dan jumlah konten, tidak bisa melihat isinya), README (secret `ADMIN_EMAILS`), `.dev.vars.example`.

### Fase 6 (NANTI, jangan dikerjakan sekarang) — Import komisi
- Import CSV laporan Shopee Affiliate → tabel `komisi` (item_id, tanggal, klik, pesanan, komisi), dicocokkan ke `link_produk` via item_id, lalu laporan konten yang paling menghasilkan. Cukup pastikan struktur kode mudah ditambah fitur ini.

---

## 5. Kualitas & dokumentasi

- Validasi input semua endpoint dengan zod; respons error konsisten `{ error: { code, message } }`.
- Tidak ada secret di kode. Buat `.dev.vars.example` berisi: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `TOKEN_ENC_KEY`, `APP_URL`, serta variabel publik untuk frontend `VITE_GOOGLE_API_KEY`, `VITE_GOOGLE_APP_ID` (project number, untuk Picker).
- Seed data contoh (beberapa konten dengan file ID palsu, link produk, akun, posting) untuk D1 lokal.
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
