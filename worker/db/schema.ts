import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { ROLES } from "@shared/access";
import { KONTEN_STATUS, KONTEN_TIPE, PLATFORMS } from "@shared/konten";

/**
 * Konvensi:
 * - Tanggal: integer detik epoch (`mode: "timestamp"` → Date di kode). Boolean: `mode: "boolean"`.
 * - Uang: integer Rupiah. ID Shopee (shop_id, item_id): text.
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

export const produk = sqliteTable(
  "produk",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    shopId: text("shop_id").notNull(),
    itemId: text("item_id").notNull(),
    nama: text("nama").notNull(),
    linkAsli: text("link_asli").notNull(),
    linkAffiliate: text("link_affiliate"),
    harga: integer("harga"),
    kategori: text("kategori"),
    catatan: text("catatan"),
    createdAt,
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    uniqueIndex("produk_user_shop_item_idx").on(t.userId, t.shopId, t.itemId),
    index("produk_user_created_idx").on(t.userId, t.createdAt),
  ],
);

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

/** File konten tetap di Google Drive pengguna; di sini hanya ID file + metadata. */
export const konten = sqliteTable(
  "konten",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    produkId: integer("produk_id")
      .notNull()
      .references(() => produk.id, { onDelete: "cascade" }),
    akunId: integer("akun_id").references(() => akun.id, { onDelete: "set null" }),
    gdriveFileId: text("gdrive_file_id").notNull(),
    namaFile: text("nama_file").notNull(),
    mimeType: text("mime_type").notNull(),
    tipe: text("tipe", { enum: KONTEN_TIPE }).notNull(),
    caption: text("caption"),
    hashtag: text("hashtag"),
    status: text("status", { enum: KONTEN_STATUS }).notNull().default("draft"),
    platform: text("platform", { enum: PLATFORMS }),
    /** Tanggal kalender WIB, disimpan sebagai pukul 00.00 WIB. */
    tanggalPosting: integer("tanggal_posting", { mode: "timestamp" }),
    createdAt,
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    uniqueIndex("konten_produk_file_idx").on(t.produkId, t.gdriveFileId),
    index("konten_user_status_idx").on(t.userId, t.status),
    check("konten_tipe_chk", sql`${t.tipe} in ('video', 'foto')`),
    check("konten_status_chk", sql`${t.status} in ('draft', 'siap', 'diposting')`),
    check("konten_platform_chk", sql`${t.platform} is null or ${t.platform} in ('shopee_video', 'tiktok', 'instagram', 'facebook')`),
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
    /** Boleh berisi {nama_produk}, {harga}, {link}. */
    isi: text("isi").notNull(),
    createdAt,
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("template_caption_user_idx").on(t.userId)],
);
