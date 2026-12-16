# Laci — catatan untuk Claude Code

Web app affiliate Shopee: tempel link → cek duplikat → simpan produk → hubungkan konten dari Google Drive → tandai diposting. File konten tidak pernah lewat/disimpan di server: upload langsung dari browser ke Drive pengguna (`Laci/<nama produk>`) atau dipilih lewat Picker; D1 hanya menyimpan ID file Drive + metadata. Spesifikasi lengkap: `SPEC.md`. **Semua UI wajib mengikuti `DESIGN.md`** (kontrak desain). Prioritas: SPEC.md & DESIGN.md > konvensi Kocek.

## Arsitektur

Satu Cloudflare Worker (`worker/index.ts`, Hono) melayani `/api/*`; frontend React (SPA) dilayani Workers Static Assets (`run_worker_first: ["/api/*"]`). Database Cloudflare D1 (`laci-db`) lewat Drizzle.

| Folder | Isi |
|---|---|
| `worker/` | API Hono: `routes/` per fitur, `lib/` (sesi, crypto AES-GCM, Google OAuth/token, http error), `db/schema.ts` |
| `src/` | React 19: `pages/` (lazy di `router.tsx`), `components/ui/` (shadcn, tambah via CLI), `components/` (StatusBadge, ResponsiveDialog, states, layout) |
| `shared/` | Dipakai FE & BE (alias `@shared`): `api-types.ts`, `access.ts`, `schemas.ts` (zod), `shopee.ts`, `konten.ts` (platform/status/tipe), `lib/` |
| `migrations/` | SQL dari drizzle-kit |

## Perintah

`pnpm dev` · `pnpm seed` (data contoh lokal, setelah login sekali) · `pnpm typecheck` · `pnpm test` · `pnpm build` · `pnpm db:generate` (setelah ubah schema) · `pnpm db:migrate:local` / `db:migrate:remote` · `pnpm cf-typegen` (setelah ubah wrangler.jsonc / .dev.vars) · `pnpm run deploy`

## Aturan

- **D1:** jangan pakai `db.transaction()`; pakai `db.batch([...])`. Maksimal 100 parameter per query: insert banyak baris = satu insert per baris dalam batch. Builder query yang dimasukkan ke batch jangan di-`await` (atau dikembalikan dari fungsi async) sebelumnya, karena itu langsung mengeksekusinya.
- Tanggal: `integer(..., { mode: "timestamp" })`. Boolean: `mode: "boolean"`. ID Shopee (`shop_id`, `item_id`): `text`. Uang: integer Rupiah.
- Setiap query data WAJIB difilter `user_id` dari sesi (`c.get("user").id`).
- Validasi semua input dengan zod (`parseJson` di `worker/lib/http.ts`). Error selalu `{ error: { code, message } }` lewat `HttpError`.
- Auth: Google OAuth + PKCE (arctic), scope maksimal `drive.file`. Sesi = token acak di cookie `laci_sid` (HttpOnly, Lax), hash SHA-256 di D1. Token Google dienkripsi AES-GCM dengan `TOKEN_ENC_KEY`.
- Endpoint publik hanya yang ada di `PUBLIC_PATHS` (`worker/index.ts`).
- Teks UI Bahasa Indonesia, "kamu", huruf kapital hanya di awal kalimat. Zona waktu Asia/Jakarta.
- Google Drive: hanya lewat `worker/lib/drive.ts` (token pengguna); error Drive dipetakan ke pesan ramah di `drive-errors.ts`. `thumbnailLink` tidak pernah disimpan.
- `VITE_*` publik dibaca dari `.dev.vars` oleh `vite.config.ts`.
- Shortcut yang disengaja ditandai komentar `shortcut: <batas>, <kapan diganti>`.
