import { z } from "zod";
import type { ProdukItem } from "./api-types.ts";

export const FILTER_KONTEN = ["semua", "tanpa_konten", "belum_diposting", "sudah_diposting"] as const;
export type FilterKonten = (typeof FILTER_KONTEN)[number];
export const FILTER_KONTEN_LABEL: Record<FilterKonten, string> = {
  semua: "Semua konten",
  tanpa_konten: "Belum ada konten",
  belum_diposting: "Ada konten belum diposting",
  sudah_diposting: "Sudah diposting",
};

export const PRODUK_PER_HALAMAN = 20;

/**
 * Query daftar produk (?cari=&kategori=&konten=&halaman=). Dipakai server untuk filter dan klien untuk
 * membaca URL. Nilai yang tidak valid jatuh ke default, tidak error: URL bisa saja diketik tangan.
 */
export const produkQuerySchema = z.object({
  cari: z.string().trim().max(100).catch(""),
  kategori: z.string().max(100).catch(""),
  konten: z.enum(FILTER_KONTEN).catch("semua"),
  halaman: z.coerce.number().int().min(1).max(10_000).catch(1),
});
export type ProdukQuery = z.infer<typeof produkQuerySchema>;

export const parseProdukQuery = (q: Record<string, string | undefined>): ProdukQuery =>
  produkQuerySchema.parse({ cari: q.cari ?? "", kategori: q.kategori ?? "", konten: q.konten ?? "semua", halaman: q.halaman ?? 1 });

export interface ProdukHalaman {
  produk: ProdukItem[];
  /** Jumlah produk yang cocok dengan filter. */
  total: number;
  /** Jumlah semua produk milik pengguna, tanpa filter. */
  totalSemua: number;
  perHalaman: number;
}

export const jumlahHalaman = (total: number, perHalaman = PRODUK_PER_HALAMAN) => Math.max(1, Math.ceil(total / perHalaman));
