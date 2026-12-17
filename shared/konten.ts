/** Konstanta konten & akun, dipakai skema DB, zod, dan UI. */

export const PLATFORMS = ["shopee_video", "tiktok", "instagram", "facebook"] as const;
export type Platform = (typeof PLATFORMS)[number];
export const PLATFORM_LABEL: Record<Platform, string> = {
  shopee_video: "Shopee Video",
  tiktok: "TikTok",
  instagram: "Instagram",
  facebook: "Facebook",
};

export const KONTEN_STATUS = ["draft", "siap", "diposting"] as const;
export type KontenStatus = (typeof KONTEN_STATUS)[number];

export const KONTEN_TIPE = ["video", "foto"] as const;
export type KontenTipe = (typeof KONTEN_TIPE)[number];

/** File di dalam satu konten: hasil akhir yang diposting, atau bahan mentah. */
export const FILE_PERAN = ["jadi", "mentah"] as const;
export type FilePeran = (typeof FILE_PERAN)[number];
export const FILE_PERAN_LABEL: Record<FilePeran, string> = { jadi: "Jadi", mentah: "Mentah" };

/** video/* → video, image/* → foto, selain itu null (ditolak). */
export function tipeDariMime(mimeType: string): KontenTipe | null {
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("image/")) return "foto";
  return null;
}

/**
 * Status "diposting" hanya lewat catatan posting: konten diposting ⇔ punya posting.
 * Mengembalikan pesan error kalau perubahan status ditolak, null kalau boleh.
 */
export function tolakUbahStatus(status: KontenStatus, adaPosting: boolean): string | null {
  if (adaPosting && status !== "diposting") return "Konten ini sudah punya catatan posting. Hapus catatan postingnya dulu untuk mengubah status.";
  if (!adaPosting && status === "diposting") return "Tandai diposting lewat tombol Tandai diposting supaya platform dan tanggalnya tercatat.";
  return null;
}

/** Posting dianggap sama (digabung, tidak dicatat dua kali) kalau akun, platform, dan tanggalnya sama. */
export const postingSama = (
  a: { akunId: number | null; platform: Platform | null; tanggalPosting: Date },
  b: { akunId: number | null; platform: Platform | null; tanggalPosting: Date },
) => a.akunId === b.akunId && a.platform === b.platform && a.tanggalPosting.getTime() === b.tanggalPosting.getTime();
