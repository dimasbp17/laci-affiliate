import { z } from "zod";
import { KONTEN_STATUS, PLATFORMS } from "./konten.ts";

export const KONTEN_PER_HALAMAN = 20;

const tanggal = z.iso.date().catch("");

/**
 * Query daftar konten (?cari=&tag=&status=&platform=&akun=&dari=&sampai=&halaman=). Dipakai server untuk filter
 * dan klien untuk membaca URL. Nilai tidak valid jatuh ke default, tidak error: URL bisa saja diketik tangan.
 * platform/akun/dari/sampai menyaring lewat catatan posting (satu posting harus memenuhi semuanya).
 */
export const kontenQuerySchema = z.object({
  cari: z.string().trim().max(100).catch(""),
  tag: z.string().trim().toLowerCase().max(30).catch(""),
  status: z.enum(["semua", ...KONTEN_STATUS]).catch("semua"),
  platform: z.enum(["semua", ...PLATFORMS]).catch("semua"),
  akun: z.coerce.number().int().min(1).nullable().catch(null),
  dari: tanggal,
  sampai: tanggal,
  halaman: z.coerce.number().int().min(1).max(10_000).catch(1),
});
export type KontenQuery = z.infer<typeof kontenQuerySchema>;

export const parseKontenQuery = (q: Record<string, string | undefined>): KontenQuery =>
  kontenQuerySchema.parse({
    cari: q.cari ?? "",
    tag: q.tag ?? "",
    status: q.status ?? "semua",
    platform: q.platform ?? "semua",
    akun: q.akun || null,
    dari: q.dari ?? "",
    sampai: q.sampai ?? "",
    halaman: q.halaman ?? 1,
  });

export const jumlahHalaman = (total: number, perHalaman = KONTEN_PER_HALAMAN) => Math.max(1, Math.ceil(total / perHalaman));
