import { z } from "zod";
import { KONTEN_STATUS, PLATFORMS } from "./konten.ts";
import { MAX_CEK_LINKS } from "./shopee.ts";

/** Skema zod bersama: validasi server (worker) dan form (src). */

export { MAX_CEK_LINKS };
export const MAX_HARGA = 1_000_000_000;

/** Teks opsional: kosong / spasi saja → null. */
const teksOpsional = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} maksimal ${max} karakter`)
    .nullish()
    .transform((v) => v || null);

export const produkFieldsSchema = z.object({
  nama: z.string().trim().min(1, "Isi nama produk").max(200, "Nama produk maksimal 200 karakter"),
  harga: z.number().int().min(0, "Harga tidak boleh minus").max(MAX_HARGA, "Harga terlalu besar").nullable(),
  kategori: teksOpsional(50, "Kategori"),
  linkAffiliate: teksOpsional(500, "Link affiliate").pipe(
    z.url({ protocol: /^https?$/, error: "Link affiliate harus diawali https://" }).nullable(),
  ),
  catatan: teksOpsional(500, "Catatan"),
});

const shopeeId = z.string().regex(/^\d{1,20}$/, "ID Shopee tidak valid");

export const produkCreateSchema = produkFieldsSchema.extend({ shopId: shopeeId, itemId: shopeeId });

export const produkBulkCreateSchema = z.object({
  produk: z.array(produkCreateSchema).min(1).max(MAX_CEK_LINKS, `Maksimal ${MAX_CEK_LINKS} produk sekali simpan`),
});

/** Isi textarea "Tempel link Shopee"; dipecah per baris di server. */
export const cekLinkSchema = z.object({ teks: z.string().max(50_000, "Teks terlalu panjang") });

export const akunSchema = z.object({
  namaAkun: z.string().trim().min(1, "Isi nama akun").max(60, "Nama akun maksimal 60 karakter"),
  platform: z.enum(PLATFORMS, { error: "Pilih platform" }),
});

/** File yang dipilih lewat Google Picker. */
export const kontenTambahSchema = z.object({
  files: z
    .array(
      z.object({
        gdriveFileId: z.string().regex(/^[\w-]{10,200}$/, "ID file Drive tidak valid"),
        namaFile: z.string().trim().min(1).max(300),
        mimeType: z.string().regex(/^(video|image)\//, "Hanya video atau foto yang bisa ditambahkan"),
      }),
    )
    .min(1)
    .max(MAX_CEK_LINKS, `Maksimal ${MAX_CEK_LINKS} file sekali tambah`),
});

export const kontenUpdateSchema = z.object({
  status: z.enum(KONTEN_STATUS, { error: "Status konten tidak valid" }),
  akunId: z.number().int().positive().nullable(),
  platform: z.enum(PLATFORMS, { error: "Platform tidak valid" }).nullable(),
  /** Tanggal kalender WIB "YYYY-MM-DD". */
  tanggalPosting: z.iso.date("Tanggal posting tidak valid").nullable(),
  caption: teksOpsional(2200, "Caption"),
  hashtag: teksOpsional(500, "Hashtag"),
});

export const templateSchema = z.object({
  nama: z.string().trim().min(1, "Isi nama template").max(60, "Nama template maksimal 60 karakter"),
  isi: z.string().trim().min(1, "Isi template masih kosong").max(2200, "Isi template maksimal 2200 karakter"),
});
export type TemplateInput = z.input<typeof templateSchema>;

export type KontenUpdateInput = z.input<typeof kontenUpdateSchema>;
export type AkunInput = z.input<typeof akunSchema>;
export type ProdukFieldsInput = z.input<typeof produkFieldsSchema>;
export type ProdukCreateInput = z.input<typeof produkCreateSchema>;
