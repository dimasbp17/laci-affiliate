import { sql } from "drizzle-orm";
import { check, index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { ROLES } from "@shared/access";
import { FILE_PERAN, KONTEN_STATUS, KONTEN_TIPE, PLATFORMS } from "@shared/konten";

/**
 * Konvensi:
 * - Tanggal: integer detik epoch (`mode: "timestamp"` → Date di kode). Boolean: `mode: "boolean"`.
 * - ID Shopee (shop_id, item_id): text.
 * - Semua tabel data punya user_id; setiap query WAJIB difilter user_id dari sesi.
 */

const createdAt = integer("created_at", { mode: "timestamp" })
  .notNull()
  .default(sql`(unixepoch())`);

export const users = sqliteTable(
  "users",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    googleSub: text("google_sub").notNull().unique(),
    email: text("email").notNull(),
    nama: text("nama").notNull(),
    foto: text("foto"),
    role: text("role", { enum: ROLES }).notNull().default("owner"),
    createdAt,
  },
  (t) => [check("users_role_chk", sql`${t.role} in ('owner', 'staff')`)],
);

/** token_hash = SHA-256 (hex) token sesi; token aslinya hanya ada di cookie. */
export const sessions = sqliteTable(
  "sessions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    createdAt,
  },
  (t) => [
    uniqueIndex("sessions_token_hash_idx").on(t.tokenHash),
    index("sessions_user_idx").on(t.userId),
    index("sessions_expires_idx").on(t.expiresAt),
  ],
);

/** Token Google terenkripsi AES-GCM (lihat worker/lib/crypto.ts). Baris dihapus = koneksi Google tidak valid. */
export const googleTokens = sqliteTable("google_tokens", {
  userId: integer("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  refreshTokenEnc: text("refresh_token_enc").notNull(),
  accessTokenEnc: text("access_token_enc"),
  accessExpiresAt: integer("access_expires_at", { mode: "timestamp" }),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const akun = sqliteTable(
  "akun",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    namaAkun: text("nama_akun").notNull(),
    platform: text("platform", { enum: PLATFORMS }).notNull(),
    createdAt,
  },
  (t) => [
    index("akun_user_idx").on(t.userId),
    check("akun_platform_chk", sql`${t.platform} in ('shopee_video', 'tiktok', 'instagram', 'facebook')`),
  ],
);

const updatedAt = integer("updated_at", { mode: "timestamp" })
  .notNull()
  .default(sql`(unixepoch())`);

/**
 * Konten v2: satu video/postingan, pusat aplikasi. File tetap di Google Drive pengguna.
 * Status "diposting" diatur lewat tabel posting (lihat worker/routes/konten.ts), bukan diketik bebas.
 */
export const konten = sqliteTable(
  "konten",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    judul: text("judul").notNull(),
    status: text("status", { enum: KONTEN_STATUS }).notNull().default("draft"),
    caption: text("caption"),
    hashtag: text("hashtag"),
    /** Folder Drive tujuan upload; diisi saat upload pertama. */
    gdriveFolderId: text("gdrive_folder_id"),
    /** Konten hasil migrasi v1: foldernya Laci/<nama produk>, bukan Laci/<YYYY-MM> <judul>. */
    folderLama: integer("folder_lama", { mode: "boolean" }).notNull().default(false),
    createdAt,
    updatedAt,
  },
  (t) => [
    index("konten_user_created_idx").on(t.userId, t.createdAt),
    index("konten_user_status_idx").on(t.userId, t.status),
    check("konten_status_chk", sql`${t.status} in ('draft', 'siap', 'diposting')`),
  ],
);

/** File Drive di dalam konten: hasil jadi atau bahan mentah. */
export const kontenFile = sqliteTable(
  "konten_file",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kontenId: integer("konten_id")
      .notNull()
      .references(() => konten.id, { onDelete: "cascade" }),
    gdriveFileId: text("gdrive_file_id").notNull(),
    namaFile: text("nama_file").notNull(),
    mimeType: text("mime_type").notNull(),
    tipe: text("tipe", { enum: KONTEN_TIPE }).notNull(),
    peran: text("peran", { enum: FILE_PERAN }).notNull().default("jadi"),
    createdAt,
  },
  (t) => [
    uniqueIndex("konten_file_konten_file_idx").on(t.kontenId, t.gdriveFileId),
    index("konten_file_user_idx").on(t.userId),
    check("konten_file_tipe_chk", sql`${t.tipe} in ('video', 'foto')`),
    check("konten_file_peran_chk", sql`${t.peran} in ('jadi', 'mentah')`),
  ],
);

/** Tag konten (huruf kecil, lihat shared/tag.ts). Pengganti entitas produk untuk pengelompokan. */
export const kontenTag = sqliteTable(
  "konten_tag",
  {
    kontenId: integer("konten_id")
      .notNull()
      .references(() => konten.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    nama: text("nama").notNull(),
  },
  (t) => [primaryKey({ columns: [t.kontenId, t.nama] }), index("konten_tag_user_nama_idx").on(t.userId, t.nama)],
);

/** Link produk Shopee yang ditempel ke konten. Satu konten boleh menempel banyak produk dari banyak toko. */
export const linkProduk = sqliteTable(
  "link_produk",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kontenId: integer("konten_id")
      .notNull()
      .references(() => konten.id, { onDelete: "cascade" }),
    shopId: text("shop_id").notNull(),
    itemId: text("item_id").notNull(),
    /** Seperti ditempel pengguna (mis. link affiliate s.shopee.co.id/…). */
    link: text("link").notNull(),
    linkAsli: text("link_asli").notNull(),
    nama: text("nama"),
    createdAt,
  },
  (t) => [
    uniqueIndex("link_produk_konten_produk_idx").on(t.kontenId, t.shopId, t.itemId),
    index("link_produk_user_item_idx").on(t.userId, t.itemId),
  ],
);

/** Satu kali posting. Platform null hanya untuk data v1 yang dulu diposting tanpa memilih platform. */
export const posting = sqliteTable(
  "posting",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kontenId: integer("konten_id")
      .notNull()
      .references(() => konten.id, { onDelete: "cascade" }),
    akunId: integer("akun_id").references(() => akun.id, { onDelete: "set null" }),
    platform: text("platform", { enum: PLATFORMS }),
    /** Tanggal kalender WIB, disimpan sebagai pukul 00.00 WIB. */
    tanggalPosting: integer("tanggal_posting", { mode: "timestamp" }).notNull(),
    /** Komisi affiliate dari posting ini (Rupiah), diisi manual dari dashboard. null = belum diisi. */
    komisi: integer("komisi"),
    createdAt,
  },
  (t) => [
    index("posting_user_tanggal_idx").on(t.userId, t.tanggalPosting),
    index("posting_konten_idx").on(t.kontenId),
    check("posting_platform_chk", sql`${t.platform} is null or ${t.platform} in ('shopee_video', 'tiktok', 'instagram', 'facebook')`),
  ],
);

export const templateCaption = sqliteTable(
  "template_caption",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    nama: text("nama").notNull(),
    /** Boleh berisi {judul}, {tag}, {daftar_link} (shared/template.ts). */
    isi: text("isi").notNull(),
    createdAt,
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("template_caption_user_idx").on(t.userId)],
);
