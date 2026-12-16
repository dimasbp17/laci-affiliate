import { z } from "zod";

/** Skema zod bersama: validasi server (worker) dan form (src). */

export const MAX_CEK_LINKS = 50;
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

export type ProdukFieldsInput = z.input<typeof produkFieldsSchema>;
export type ProdukCreateInput = z.input<typeof produkCreateSchema>;
