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

/** video/* → video, image/* → foto, selain itu null (ditolak). */
export function tipeDariMime(mimeType: string): KontenTipe | null {
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("image/")) return "foto";
  return null;
}
