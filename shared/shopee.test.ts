import { describe, expect, it } from "vitest";
import { linkAffiliateDari, parseShopeeLink, pecahLink, produkLinkAsli, toUrl } from "./shopee.ts";

const IDS = { shopId: "123456", itemId: "7890123456" };

describe("parseShopeeLink: valid", () => {
  it.each([
    "https://shopee.co.id/Kaos-Polos-Cotton-Combed-30s-i.123456.7890123456",
    "https://shopee.co.id/Kaos-Polos-i.123456.7890123456?sp_atk=abc&xptdk=def",
    "http://shopee.co.id/Kaos-Polos-i.123456.7890123456",
    "https://www.shopee.co.id/Kaos-Polos-i.123456.7890123456",
    "https://m.shopee.co.id/Kaos-Polos-i.123456.7890123456",
    "shopee.co.id/Kaos-Polos-i.123456.7890123456",
    "  https://shopee.co.id/Kaos-Polos-i.123456.7890123456  ",
    "https://shopee.co.id/Kaos%20Polos%20Murah-i.123456.7890123456",
    "https://shopee.co.id/Kaos-Polos-v2.0-i.123456.7890123456",
    "https://shopee.co.id/i.123456.7890123456",
    "https://shopee.co.id/product/123456/7890123456",
    "https://shopee.co.id/product/123456/7890123456/",
    "https://shopee.co.id/product/123456/7890123456?smtt=0.0.9",
    "https://shopee.co.id/tokobaju.official/123456/7890123456",
    "https://shopee.co.id/universal-link/product/123456/7890123456?utm_source=x",
    "https://shopee.co.id/Kaos-Polos-i.123456.7890123456#reviews",
    "HTTPS://SHOPEE.CO.ID/product/123456/7890123456",
    "https://shopee.co.id/product/123456/\n7890123456",
  ])("%s", (link) => {
    expect(parseShopeeLink(link)).toEqual(IDS);
  });
});

describe("parseShopeeLink: tidak valid", () => {
  it.each([
    "",
    "   ",
    "bukan link",
    "https://tokopedia.com/Kaos-Polos-i.123456.7890123456",
    "https://shopee.com.my/Kaos-Polos-i.123456.7890123456",
    "https://shopee.co.id.evil.com/Kaos-Polos-i.123456.7890123456",
    "https://evil.com/shopee.co.id/product/123456/7890123456",
    "https://shopee.co.id/",
    "https://shopee.co.id/search?keyword=kaos",
    "https://shopee.co.id/tokobaju.official",
    "https://shopee.co.id/Kaos-Polos-i.123456",
    "https://shopee.co.id/Kaos-Polos-i.abc.def",
    "https://shopee.co.id/product/123456",
    "https://shopee.co.id/product/abc/7890123456",
    "https://shopee.co.id/a/b/123456/7890123456",
    "https://id.shp.ee/AbCdEf1",
    "ftp://shopee.co.id/product/123456/7890123456",
    "javascript:alert(1)",
  ])("%j", (link) => {
    expect(parseShopeeLink(link)).toBeNull();
  });
});

describe("helper", () => {
  it("toUrl menolak protokol selain http(s)", () => {
    expect(toUrl("javascript:alert(1)")).toBeNull();
    expect(toUrl("shp.ee/abc")?.href).toBe("https://shp.ee/abc");
  });
  it("linkAffiliateDari hanya untuk s.shopee.co.id", () => {
    expect(linkAffiliateDari(" s.shopee.co.id/AbC123 ")).toBe("https://s.shopee.co.id/AbC123");
    expect(linkAffiliateDari("https://id.shp.ee/AbC123")).toBeNull();
    expect(linkAffiliateDari("https://shopee.co.id/product/1/2")).toBeNull();
  });
  it("produkLinkAsli tanpa parameter pelacak", () => {
    expect(produkLinkAsli(IDS)).toBe("https://shopee.co.id/product/123456/7890123456");
  });
});

describe("pecahLink", () => {
  it("pangkas, buang baris kosong, gabung duplikat", () => {
    expect(pecahLink("  https://a \r\n\nhttps://b\nhttps://a\n   ")).toEqual(["https://a", "https://b"]);
    expect(pecahLink("")).toEqual([]);
  });
});
