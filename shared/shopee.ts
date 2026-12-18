/** Parser link produk Shopee Indonesia. Dipakai worker (cek link) dan tes. */

const PRODUCT_HOSTS = new Set(["shopee.co.id", "www.shopee.co.id", "m.shopee.co.id"]);
/** Link pendek yang harus di-resolve di server (worker/lib/resolve-link.ts). */
export const SHORT_HOSTS = new Set(["shp.ee", "id.shp.ee", "s.shopee.co.id"]);
/** Batas link sekali cek (di sini, bukan di schemas.ts, supaya landing tidak ikut memuat zod). */
export const MAX_CEK_LINKS = 20;

export interface ShopeeIds {
  shopId: string;
  itemId: string;
}

/** URL dari teks tempelan: spasi dibuang, tanpa protokol dianggap https. null kalau bukan URL http(s). */
export function toUrl(input: string): URL | null {
  const text = input.replace(/\s+/g, "");
  if (!text) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

export const isShortShopeeHost = (url: URL) => SHORT_HOSTS.has(url.hostname);

/**
 * shop_id & item_id dari link produk lengkap. Format yang dikenali:
 * - /Nama-Produk-i.{shop}.{item}
 * - /product/{shop}/{item}
 * - /{username}/{shop}/{item}
 * (boleh diawali /universal-link, ada query string, trailing slash)
 */
export function parseShopeeLink(input: string | URL): ShopeeIds | null {
  const url = typeof input === "string" ? toUrl(input) : input;
  if (!url || !PRODUCT_HOSTS.has(url.hostname)) return null;

  let segments = url.pathname.split("/").filter(Boolean);
  if (segments[0] === "universal-link") segments = segments.slice(1);

  if (segments.length === 1) {
    const m = segments[0]!.match(/(?:^|-)i\.(\d+)\.(\d+)$/);
    return m ? { shopId: m[1]!, itemId: m[2]! } : null;
  }
  if (segments.length === 3 && /^\d+$/.test(segments[1]!) && /^\d+$/.test(segments[2]!)) {
    return { shopId: segments[1]!, itemId: segments[2]! };
  }
  return null;
}

/** Link affiliate (format Shopee Affiliate: s.shopee.co.id/…) dalam bentuk URL lengkap, atau null. */
export function linkAffiliateDari(input: string): string | null {
  const url = toUrl(input);
  return url?.hostname === "s.shopee.co.id" ? url.href : null;
}

/** Teks tempelan → link per baris: dipangkas, baris kosong dibuang, duplikat persis digabung (urutan tetap). */
export const pecahLink = (teks: string) => [
  ...new Set(
    teks
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean),
  ),
];

/** Link produk bersih tanpa parameter pelacak, disimpan sebagai link_asli. */
export const produkLinkAsli = ({ shopId, itemId }: ShopeeIds) => `https://shopee.co.id/product/${shopId}/${itemId}`;
