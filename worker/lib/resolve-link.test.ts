import { describe, expect, it, vi } from "vitest";
import { resolveSemua, resolveShopeeLink } from "./resolve-link";

const redirect = (location: string, status = 302) => new Response(null, { status, headers: { Location: location } });

/** fetch palsu: tiap URL yang diminta dijawab dari peta. */
function fakeFetch(map: Record<string, () => Response | Promise<Response>>) {
  return vi.fn(async (input: string | URL | Request) => {
    const key = input.toString();
    const handler = map[key];
    if (!handler) throw new Error(`URL tak terduga: ${key}`);
    return handler();
  }) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
}

describe("resolveShopeeLink", () => {
  it("link lengkap langsung di-parse tanpa fetch", async () => {
    const f = fakeFetch({});
    expect(await resolveShopeeLink("https://shopee.co.id/product/1/2", f)).toEqual({ ok: true, shopId: "1", itemId: "2" });
    expect(f).not.toHaveBeenCalled();
  });

  it("mengikuti rantai redirect link pendek sampai link produk", async () => {
    const f = fakeFetch({
      "https://id.shp.ee/AbC123": () => redirect("https://s.shopee.co.id/xyz"),
      "https://s.shopee.co.id/xyz": () => redirect("https://shopee.co.id/opaanlp?x=1", 301),
      // Redirect relatif di dalam shopee.co.id
      "https://shopee.co.id/opaanlp?x=1": () => redirect("/universal-link/product/11/22?utm_source=aff"),
    });
    expect(await resolveShopeeLink(" id.shp.ee/AbC123 ", f)).toEqual({ ok: true, shopId: "11", itemId: "22" });
    expect(f).toHaveBeenCalledTimes(3);
    expect(f.mock.calls[0]![1]).toMatchObject({ redirect: "manual" });
  });

  it("berhenti setelah 5 redirect", async () => {
    let n = 0;
    const f = vi.fn(async () => redirect(`https://s.shopee.co.id/loop${n++}`)) as unknown as typeof fetch;
    const r = await resolveShopeeLink("https://shp.ee/start", f);
    expect(r.ok).toBe(false);
    expect(f).toHaveBeenCalledTimes(5);
  });

  it("menolak redirect ke host di luar Shopee (SSRF)", async () => {
    const f = fakeFetch({ "https://shp.ee/a": () => redirect("http://169.254.169.254/latest/meta-data") });
    expect(await resolveShopeeLink("https://shp.ee/a", f)).toEqual({ ok: false, alasan: expect.stringMatching(/luar Shopee/) });
  });

  it("menolak host bukan Shopee tanpa fetch sama sekali", async () => {
    const f = fakeFetch({});
    expect((await resolveShopeeLink("https://bit.ly/abc", f)).ok).toBe(false);
    expect((await resolveShopeeLink("http://localhost:8787/x", f)).ok).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });

  it("link Shopee yang bukan produk", async () => {
    const r = await resolveShopeeLink("https://shopee.co.id/search?keyword=kaos", fakeFetch({}));
    expect(r).toEqual({ ok: false, alasan: expect.stringMatching(/bukan halaman produk/) });
  });

  it("respons bukan redirect atau redirect ke halaman non-produk lalu berhenti", async () => {
    const f = fakeFetch({
      "https://shp.ee/a": () => redirect("https://shopee.co.id/"),
      "https://shopee.co.id/": () => new Response("ok", { status: 200 }),
    });
    expect((await resolveShopeeLink("https://shp.ee/a", f)).ok).toBe(false);
  });

  it("timeout dan error jaringan", async () => {
    const timeout = vi.fn(async () => {
      throw new DOMException("timeout", "TimeoutError");
    }) as unknown as typeof fetch;
    expect(await resolveShopeeLink("https://shp.ee/a", timeout)).toEqual({ ok: false, alasan: expect.stringMatching(/lama/) });
    const down = vi.fn(async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;
    expect(await resolveShopeeLink("https://shp.ee/a", down)).toEqual({ ok: false, alasan: expect.stringMatching(/tidak bisa dibuka/) });
  });
});

describe("resolveSemua", () => {
  it("paling banyak 6 fetch bersamaan, urutan hasil mengikuti input", async () => {
    let jalan = 0;
    let puncak = 0;
    const f = (async (input: string | URL | Request) => {
      puncak = Math.max(puncak, ++jalan);
      await new Promise((r) => setTimeout(r, 5));
      jalan--;
      const n = input.toString().split("/").pop();
      return redirect(`https://shopee.co.id/product/1/${n}`);
    }) as typeof fetch;
    const links = Array.from({ length: 20 }, (_, i) => `https://s.shopee.co.id/${i}`);
    const hasil = await resolveSemua(links, f);
    expect(puncak).toBe(6);
    expect(hasil.map((r) => (r.ok ? r.itemId : null))).toEqual(links.map((_, i) => String(i)));
  });
});
