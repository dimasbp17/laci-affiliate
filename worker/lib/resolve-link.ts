import { isShortShopeeHost, parseShopeeLink, SHORT_HOSTS, toUrl, type ShopeeIds } from "@shared/shopee";

export type ResolveResult = ({ ok: true } & ShopeeIds) | { ok: false; alasan: string };

const MAX_REDIRECTS = 5;
const TIMEOUT_MS = 5_000;
/** Host yang boleh diikuti saat resolve (cegah SSRF): link pendek + domain produk Shopee. */
const ALLOWED_HOSTS = new Set([...SHORT_HOSTS, "shopee.co.id", "www.shopee.co.id", "m.shopee.co.id"]);

const ALASAN = {
  bukanShopee: "Bukan link Shopee Indonesia.",
  bukanProduk: "Link Shopee ini bukan halaman produk.",
  gagalBuka: "Link pendek tidak bisa dibuka. Buka di browser, lalu salin link produk lengkapnya.",
  lambat: "Shopee terlalu lama merespons. Coba cek lagi.",
  keluarShopee: "Link pendek ini mengarah ke luar Shopee.",
};

/**
 * shop_id & item_id dari link apa pun yang ditempel. Link pendek (shp.ee, s.shopee.co.id) diikuti
 * redirect-nya (maks 5 kali, hanya host Shopee) sampai ketemu link produk.
 */
export async function resolveShopeeLink(input: string, fetchFn: typeof fetch = fetch): Promise<ResolveResult> {
  let url = toUrl(input);
  if (!url) return { ok: false, alasan: ALASAN.bukanShopee };

  const direct = parseShopeeLink(url);
  if (direct) return { ok: true, ...direct };
  if (!isShortShopeeHost(url)) return { ok: false, alasan: ALLOWED_HOSTS.has(url.hostname) ? ALASAN.bukanProduk : ALASAN.bukanShopee };

  for (let i = 0; i < MAX_REDIRECTS; i++) {
    let res: Response;
    try {
      res = await fetchFn(url, { redirect: "manual", signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (err) {
      return { ok: false, alasan: (err as Error).name === "TimeoutError" ? ALASAN.lambat : ALASAN.gagalBuka };
    }
    const location = res.headers.get("Location");
    if (res.status < 300 || res.status >= 400 || !location) return { ok: false, alasan: ALASAN.gagalBuka };

    let next: URL;
    try {
      next = new URL(location, url);
    } catch {
      return { ok: false, alasan: ALASAN.gagalBuka };
    }
    if (next.protocol !== "https:" && next.protocol !== "http:") return { ok: false, alasan: ALASAN.keluarShopee };
    if (!ALLOWED_HOSTS.has(next.hostname)) return { ok: false, alasan: ALASAN.keluarShopee };

    const ids = parseShopeeLink(next);
    if (ids) return { ok: true, ...ids };
    url = next;
  }
  return { ok: false, alasan: ALASAN.gagalBuka };
}

/** Worker hanya membuka 6 koneksi keluar bersamaan; sisanya antre dan timeout-nya sudah berjalan selama antre. */
const PARALEL = 6;

/** resolveShopeeLink untuk banyak link, paling banyak 6 berjalan bersamaan. Urutan hasil = urutan input. */
export async function resolveSemua(links: readonly string[], fetchFn: typeof fetch = fetch): Promise<ResolveResult[]> {
  const hasil: ResolveResult[] = new Array(links.length);
  let berikut = 0;
  const jalur = async () => {
    while (berikut < links.length) {
      const i = berikut++;
      hasil[i] = await resolveShopeeLink(links[i]!, fetchFn);
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALEL, links.length) }, jalur));
  return hasil;
}
