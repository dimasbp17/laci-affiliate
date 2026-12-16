import { describe, expect, it } from "vitest";
import { isiTemplate } from "./template.ts";

const p = { nama: "Kaos Polos", harga: 45000, linkAffiliate: "https://s.shopee.co.id/abc", linkAsli: "https://shopee.co.id/product/1/2" };

describe("isiTemplate", () => {
  it("isi semua placeholder, berulang juga", () => {
    expect(isiTemplate("{nama_produk} cuma {harga}! {nama_produk} → {link}", p)).toBe(
      "Kaos Polos cuma Rp45.000! Kaos Polos → https://s.shopee.co.id/abc",
    );
  });
  it("tanpa link affiliate pakai link Shopee; tanpa harga jadi kosong", () => {
    expect(isiTemplate("{harga}|{link}", { ...p, harga: null, linkAffiliate: null })).toBe("|https://shopee.co.id/product/1/2");
  });
  it("placeholder tak dikenal dibiarkan", () => {
    expect(isiTemplate("{diskon}", p)).toBe("{diskon}");
  });
});
