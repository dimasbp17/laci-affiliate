# Laci

**Laci Affiliate**: arsip konten affiliate Shopee di Google Drive kamu. Satu konten = satu video: file jadi dan bahan mentahnya, caption, link produk yang ditempel (boleh banyak, dari toko berbeda), dan catatan posting per akun. Tempel link produk untuk tahu video mana saja yang pernah memakainya. File tetap di Google Drive kamu; Laci hanya menyimpan ID file dan catatannya.

**Stack:** React 19 + Vite + Tailwind 4 + shadcn/ui, Hono di Cloudflare Workers, Cloudflare D1 + Drizzle, Zod, TanStack Query, Vitest. Arsitektur & aturan kode: lihat `CLAUDE.md`. Desain: `DESIGN.md`.

## Kebutuhan

- Node.js 24+ dan pnpm
- Akun Google Cloud (untuk login & Drive) dan akun Cloudflare (untuk deploy)

## 1. Google Cloud Console

1. Buat project baru di <https://console.cloud.google.com>.
2. **APIs & Services → Library:** aktifkan **Google Drive API** dan **Google Picker API**.
3. **OAuth consent screen** (Google Auth Platform):
   - User type **External**, isi nama aplikasi "Laci" dan email kontak.
   - **Data access / Scopes:** tambahkan `openid`, `email`, `profile`, dan `.../auth/drive.file`.
   - Selama status **Testing**, tambahkan email Google kamu di **Test users**.
4. **Credentials → Create credentials → OAuth client ID**, tipe **Web application**:
   - Authorized JavaScript origins: `http://localhost:5173` dan `https://laci.dimasbp.my.id`
   - Authorized redirect URIs: `http://localhost:5173/api/auth/google/callback` dan `https://laci.dimasbp.my.id/api/auth/google/callback`
   - Salin **Client ID** dan **Client secret**.
5. **Credentials → Create credentials → API key** (untuk Google Picker, memilih file dari Drive):
   - API restrictions: hanya **Google Picker API**.
   - Application restrictions → Websites: `http://localhost:5173/*` dan `https://laci.dimasbp.my.id/*`.
6. **Project number** (untuk `VITE_GOOGLE_APP_ID`, hanya angka): ada di **IAM & Admin → Settings** atau dashboard project. Tanpa ini, file yang dipilih lewat Picker tidak bisa dibaca dengan izin `drive.file`.

## 2. Isi `.dev.vars`

```bash
cp .dev.vars.example .dev.vars
```

| Variabel | Isi |
|---|---|
| `GOOGLE_CLIENT_ID` | Client ID dari langkah 1.4 |
| `GOOGLE_CLIENT_SECRET` | Client secret dari langkah 1.4 |
| `TOKEN_ENC_KEY` | 32 byte acak base64: `node -e "console.log(crypto.getRandomValues(Buffer.alloc(32)).toString('base64'))"` |
| `APP_URL` | `http://localhost:5173` (lokal) |
| `VITE_GOOGLE_API_KEY` | API key dari langkah 1.5 (`AIza…`) |
| `VITE_GOOGLE_APP_ID` | Project number dari langkah 1.6 |

Variabel `VITE_*` publik (ikut ke kode frontend) dan dibaca `vite.config.ts` dari `.dev.vars`. Setelah mengubahnya, jalankan ulang `pnpm dev`.

> Jangan ganti `TOKEN_ENC_KEY` setelah ada pengguna: token Google yang tersimpan jadi tidak bisa dibuka dan semua orang harus login ulang.

## 3. Menjalankan di laptop

```bash
pnpm install
pnpm db:migrate:local     # buat tabel di D1 lokal (.wrangler/state)
pnpm dev                  # http://localhost:5173
```

Data contoh (opsional): login sekali dulu, lalu `pnpm seed`. Konten (beserta file, tag, link produk, dan posting), akun posting, dan template caption milik pengguna pertama di database lokal **dihapus** lalu diisi ulang dengan data contoh. ID file Drive konten contoh palsu, jadi thumbnail-nya tampil sebagai ikon. Script ini menolak jalan ke database online.

Buka `http://localhost:5173`, klik **Masuk dengan Google**, dan centang izin Google Drive. Halaman acuan komponen (hanya saat dev): `http://localhost:5173/dev/ui`.

| Perintah | Fungsi |
|---|---|
| `pnpm test` | Tes Vitest (`shared/**`, `worker/lib/**`) |
| `pnpm typecheck` | Cek tipe |
| `pnpm build` | Build produksi ke `dist/` |
| `pnpm db:generate` | Buat migrasi baru setelah mengubah `worker/db/schema.ts` |
| `pnpm cf-typegen` | Perbarui tipe binding setelah mengubah `wrangler.jsonc` / `.dev.vars` |

## 4. Deploy ke Cloudflare (pertama kali)

```bash
pnpm exec wrangler login
pnpm exec wrangler d1 create laci-db --location apac
```

Salin `database_id` yang muncul ke `wrangler.jsonc` (ganti `00000000-…`). Database lokal disimpan per id, jadi jalankan lagi `pnpm db:migrate:local` setelahnya.

```bash
pnpm db:migrate:remote
pnpm exec wrangler secret put GOOGLE_CLIENT_ID
pnpm exec wrangler secret put GOOGLE_CLIENT_SECRET
pnpm exec wrangler secret put TOKEN_ENC_KEY        # buat kunci baru, jangan pakai kunci lokal
pnpm exec wrangler secret put APP_URL              # https://laci.dimasbp.my.id
pnpm run deploy
```

Variabel `VITE_*` dibaca saat build, jadi harus terisi di laptop yang menjalankan deploy.

## Deploy berikutnya

```bash
pnpm db:migrate:remote    # hanya kalau ada file baru di migrations/
pnpm run deploy
```

> Migrasi `0004_konten_v2` memindahkan data v1 (produk → konten) lalu menghapus tabel `produk`. Cadangkan database online dulu: `pnpm wrangler d1 export laci-db --remote --output cadangan-v1.sql`.
