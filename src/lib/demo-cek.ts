import { isShortShopeeHost, MAX_CEK_LINKS, parseShopeeLink, toUrl, type ShopeeIds } from "@shared/shopee";

/** Satu-satunya produk di "laci contoh" landing. Link lain yang valid dianggap baru. */
export const PRODUK_CONTOH = {
  shopId: "402115",
  itemId: "8812345",
  nama: "Kaos Polos Cotton Combed 30s",
  meta: "3 konten · terakhir diposting 3 Des",
  tanggal: "3 Des",
};

export const TEKS_CONTOH = [
  "https://shopee.co.id/Kaos-Polos-Cotton-Combed-30s-i.402115.8812345",
  "https://shopee.co.id/product/77123/2290551",
  "https://www.tokopedia.com/toko/sepatu-lari",
].join("\n");

export type HasilDemo =
  | ({ status: "baru" | "sudah_ada"; link: string } & ShopeeIds)
  | { status: "pendek"; link: string }
  | { status: "tidak_valid"; link: string; alasan: string };

/**
 * Cek link versi landing: aturan baca link sama dengan aplikasi, tanpa API. Link pendek tidak bisa
 * dibuka di browser, jadi ditandai terpisah. Link ke produk yang sama digabung, seperti di aplikasi.
 */
export function cekContoh(teks: string): HasilDemo[] | { error: string } {
  const links = [...new Set(teks.split(/\r?\n/).map((l) => l.trim()).filter(Boolean))];
  if (links.length > MAX_CEK_LINKS) return { error: `Maksimal ${MAX_CEK_LINKS} link sekali cek (kamu menempel ${links.length})` };
  const sudah = new Set<string>();
  const hasil: HasilDemo[] = [];
  for (const link of links) {
    const url = toUrl(link);
    if (url && isShortShopeeHost(url)) {
      hasil.push({ status: "pendek", link });
      continue;
    }
    const ids = url && parseShopeeLink(url);
    if (!ids) {
      const shopee = url?.hostname.endsWith("shopee.co.id");
      hasil.push({ status: "tidak_valid", link, alasan: shopee ? "Link Shopee ini bukan halaman produk." : "Bukan link Shopee Indonesia." });
      continue;
    }
    const key = `${ids.shopId}.${ids.itemId}`;
    if (sudah.has(key)) continue;
    sudah.add(key);
    const ada = ids.shopId === PRODUK_CONTOH.shopId && ids.itemId === PRODUK_CONTOH.itemId;
    hasil.push({ status: ada ? "sudah_ada" : "baru", link, ...ids });
  }
  return hasil;
}
