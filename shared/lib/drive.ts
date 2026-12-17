/** Helper murni Google Drive, dipakai worker (query folder) dan frontend (upload resumable). */
import { toWIBDate } from "./date.ts";

/** Nilai string untuk parameter q Drive API: \ dan ' di-escape. */
export const escapeDriveQuery = (v: string) => v.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

/** Nama folder produk v1 di Drive (Laci/<nama produk>): tanpa spasi berlebih, maksimal 100 karakter. Dipakai konten hasil migrasi. */
export const namaFolderProduk = (nama: string) => nama.replace(/\s+/g, " ").trim().slice(0, 100) || "Tanpa nama";

/** Nama folder konten v2: "<YYYY-MM> <judul>", bulan dibuat menurut WIB, supaya folder di Drive urut waktu. */
export const namaFolderKonten = (judul: string, dibuat: Date | string) => `${toWIBDate(dibuat).slice(0, 7)} ${namaFolderProduk(judul)}`;

/**
 * Offset berikutnya dari header Range respons 308 upload resumable ("bytes=0-1234" → 1235).
 * Tanpa header Range berarti Google belum menerima byte apa pun.
 */
export function nextUploadOffset(range: string | null): number {
  const m = range?.match(/^bytes=0-(\d+)$/);
  return m ? Number(m[1]) + 1 : 0;
}
