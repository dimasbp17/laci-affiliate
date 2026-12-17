import { describe, expect, it } from "vitest";
import { cekContoh, TEKS_CONTOH } from "./demo-cek";

describe("cekContoh", () => {
  it("teks contoh: pernah, baru, tidak valid", () => {
    expect(cekContoh(TEKS_CONTOH)).toMatchObject([{ status: "sudah_ada" }, { status: "baru" }, { status: "tidak_valid", alasan: "Bukan link Shopee Indonesia." }]);
  });

  it("link pendek dipisah, produk sama digabung, halaman non-produk Shopee", () => {
    const teks = "s.shopee.co.id/3fKq9xTb\nshopee.co.id/product/1/2\nhttps://shopee.co.id/x-i.1.2?ref=a\nshopee.co.id/cart";
    expect(cekContoh(teks)).toEqual([
      { status: "pendek", link: "s.shopee.co.id/3fKq9xTb" },
      { status: "baru", link: "shopee.co.id/product/1/2", shopId: "1", itemId: "2" },
      { status: "tidak_valid", link: "shopee.co.id/cart", alasan: "Link Shopee ini bukan halaman produk." },
    ]);
  });

  it("lebih dari 50 link ditolak", () => {
    const teks = Array.from({ length: 51 }, (_, i) => `shopee.co.id/product/1/${i}`).join("\n");
    expect(cekContoh(teks)).toHaveProperty("error");
  });
});
