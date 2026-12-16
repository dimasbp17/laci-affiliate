/** Helper murni Google Drive, dipakai worker (query folder) dan frontend (upload resumable). */

/** Nilai string untuk parameter q Drive API: \ dan ' di-escape. */
export const escapeDriveQuery = (v: string) => v.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

/** Nama folder produk di Drive: tanpa spasi berlebih, maksimal 100 karakter. */
export const namaFolderProduk = (nama: string) => nama.replace(/\s+/g, " ").trim().slice(0, 100) || "Tanpa nama";

/**
 * Offset berikutnya dari header Range respons 308 upload resumable ("bytes=0-1234" → 1235).
 * Tanpa header Range berarti Google belum menerima byte apa pun.
 */
export function nextUploadOffset(range: string | null): number {
  const m = range?.match(/^bytes=0-(\d+)$/);
  return m ? Number(m[1]) + 1 : 0;
}
