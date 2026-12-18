import { describe, expect, it } from "vitest";
import { MAX_CEK_LINKS } from "@shared/shopee";
import { tempelContoh, TEKS_CONTOH } from "./demo-link";

describe("tempelContoh", () => {
  it("teks contoh: dipakai di video lain, belum, tidak valid", () => {
    expect(tempelContoh(TEKS_CONTOH)).toMatchObject({
      link: [{ status: "dipakai" }, { status: "belum" }],
      tidakValid: [{ alasan: "Bukan link Shopee Indonesia." }],
      dilewati: 0,
    });
  });

  it("link pendek dipisah, produk sama digabung, halaman non-produk Shopee", () => {
    const teks = "s.shopee.co.id/3fKq9xTb\nshopee.co.id/product/1/2\nhttps://shopee.co.id/x-i.1.2?ref=a\nshopee.co.id/cart";
    expect(tempelContoh(teks)).toEqual({
      link: [
        { status: "pendek", link: "s.shopee.co.id/3fKq9xTb" },
        { status: "belum", link: "shopee.co.id/product/1/2", shopId: "1", itemId: "2" },
      ],
      tidakValid: [{ link: "shopee.co.id/cart", alasan: "Link Shopee ini bukan halaman produk." }],
      dilewati: 1,
    });
  });

  it("link yang sudah ada di konten dilewati", () => {
    expect(tempelContoh("shopee.co.id/product/1/2", new Set(["1.2"]))).toEqual({ link: [], tidakValid: [], dilewati: 1 });
  });

  it(`lebih dari ${MAX_CEK_LINKS} link ditolak`, () => {
    const teks = Array.from({ length: MAX_CEK_LINKS + 1 }, (_, i) => `shopee.co.id/product/1/${i}`).join("\n");
    expect(tempelContoh(teks)).toHaveProperty("error");
  });
});
