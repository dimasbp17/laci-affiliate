// Tanpa binding Cloudflare supaya bisa dites di Node.
import { HttpError } from "./http";

export const googleReauth = () =>
  new HttpError(403, "google_reauth", "Akses Google perlu disambungkan ulang. Keluar, lalu masuk lagi dengan Google.");

const QUOTA_REASONS = new Set(["userRateLimitExceeded", "rateLimitExceeded", "dailyLimitExceeded", "quotaExceeded"]);

/** Error Drive API → pesan ramah + langkah perbaikan (DESIGN.md §6). */
export function driveError(status: number, reason?: string): HttpError {
  if (status === 401) return googleReauth();
  if (status === 404) {
    return new HttpError(
      404,
      "drive_not_found",
      "File tidak ditemukan di Google Drive. Mungkin sudah dihapus atau dipindah. Hapus konten ini dari Laci, lalu tambahkan ulang dari Drive.",
    );
  }
  if (status === 429 || (status === 403 && reason && QUOTA_REASONS.has(reason))) {
    return new HttpError(429, "drive_quota", "Kuota Google Drive sedang habis. Coba lagi beberapa menit lagi.");
  }
  if (reason === "storageQuotaExceeded") {
    return new HttpError(403, "drive_full", "Penyimpanan Google Drive kamu penuh. Kosongkan ruang di Drive, lalu coba lagi.");
  }
  if (status === 403) {
    return new HttpError(
      403,
      "drive_forbidden",
      "Laci tidak punya akses ke file ini lagi. Hapus konten ini dari Laci, lalu tambahkan ulang lewat tombol Tambah dari Drive.",
    );
  }
  return new HttpError(502, "google_unavailable", "Google Drive sedang tidak bisa dihubungi. Coba lagi sebentar lagi.");
}

export const fileDiSampah = () =>
  new HttpError(
    404,
    "drive_trashed",
    "File ini ada di Sampah Google Drive. Pulihkan dari Sampah, atau hapus konten ini dari Laci.",
  );

/** Token Google hanya boleh dikirim ke host gambar milik Google. */
export function isGoogleThumbnailHost(link: string): boolean {
  try {
    const { protocol, hostname } = new URL(link);
    return protocol === "https:" && (hostname.endsWith(".googleusercontent.com") || hostname === "drive.google.com");
  } catch {
    return false;
  }
}
