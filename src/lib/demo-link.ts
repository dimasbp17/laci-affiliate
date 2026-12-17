import { isShortShopeeHost, MAX_CEK_LINKS, parseShopeeLink, toUrl, type ShopeeIds } from "@shared/shopee";

/** Konten contoh di demo landing. */
export const KONTEN_CONTOH = { judul: "Review kaos polos 3 warna", tag: ["kaos", "ootd"] };

/** Satu-satunya produk yang sudah ada di "laci contoh", dipakai di dua video lain. */
export const PRODUK_DIPAKAI = {
  shopId: "402115",
  itemId: "8812345",
  video: ["OOTD kaos polos seminggu", "Kaos kerja di bawah 50 ribu"],
};

export const TEKS_CONTOH = [
  "https://shopee.co.id/Kaos-Polos-Cotton-Combed-30s-i.402115.8812345",
  "https://shopee.co.id/product/77123/2290551",
  "https://www.tokopedia.com/toko/sepatu-lari",
].join("\n");

export type LinkDemo = ({ status: "dipakai" | "belum"; link: string } & ShopeeIds) | { status: "pendek"; link: string };
export type TempelDemo = { link: LinkDemo[]; tidakValid: { link: string; alasan: string }[]; dilewati: number } | { error: string };

/** Kunci gabung: produk yang sama = satu link, seperti di aplikasi. Link pendek belum dibuka, jadi pakai teksnya. */
export const kunciLink = (l: LinkDemo) => (l.status === "pendek" ? l.link : `${l.shopId}.${l.itemId}`);

/**
 * Tempel link versi landing: aturan baca link sama dengan aplikasi, tanpa API. Link pendek tidak bisa
 * dibuka di browser, jadi ditandai terpisah. `ada` = kunci link yang sudah ada di konten contoh.
 */
export function tempelContoh(teks: string, ada: ReadonlySet<string> = new Set()): TempelDemo {
  const baris = [
    ...new Set(
      teks
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean),
    ),
  ];
  if (baris.length > MAX_CEK_LINKS) return { error: `Maksimal ${MAX_CEK_LINKS} link sekali tempel (kamu menempel ${baris.length})` };
  const sudah = new Set(ada);
  const hasil: Exclude<TempelDemo, { error: string }> = { link: [], tidakValid: [], dilewati: 0 };
  for (const link of baris) {
    const url = toUrl(link);
    const ids = url && !isShortShopeeHost(url) ? parseShopeeLink(url) : null;
    let l: LinkDemo;
    if (url && isShortShopeeHost(url)) l = { status: "pendek", link };
    else if (ids) {
      const dipakai = ids.shopId === PRODUK_DIPAKAI.shopId && ids.itemId === PRODUK_DIPAKAI.itemId;
      l = { status: dipakai ? "dipakai" : "belum", link, ...ids };
    } else {
      const shopee = url?.hostname.endsWith("shopee.co.id");
      hasil.tidakValid.push({ link, alasan: shopee ? "Link Shopee ini bukan halaman produk." : "Bukan link Shopee Indonesia." });
      continue;
    }
    if (sudah.has(kunciLink(l))) {
      hasil.dilewati++;
      continue;
    }
    sudah.add(kunciLink(l));
    hasil.link.push(l);
  }
  return hasil;
}
