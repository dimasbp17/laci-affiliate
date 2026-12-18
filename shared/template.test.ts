import { describe, expect, it } from "vitest";
import { isiTemplate, sisipkan } from "./template.ts";

const k = { judul: "Review lampu tidur", tag: ["lampu", "kamar tidur"], link: ["https://s.shopee.co.id/a", "https://s.shopee.co.id/b"] };

describe("isiTemplate", () => {
  it("isi semua placeholder, berulang juga", () => {
    expect(isiTemplate("{judul}! {tag}\n{daftar_link}\n{judul}", k)).toBe(
      "Review lampu tidur! #lampu #kamartidur\nhttps://s.shopee.co.id/a\nhttps://s.shopee.co.id/b\nReview lampu tidur",
    );
  });
  it("tanpa tag dan link jadi kosong", () => {
    expect(isiTemplate("[{tag}|{daftar_link}]", { ...k, tag: [], link: [] })).toBe("[|]");
  });
  it("placeholder tak dikenal dan placeholder v1 dibiarkan", () => {
    expect(isiTemplate("{diskon} {harga}", k)).toBe("{diskon} {harga}");
  });
});

describe("sisipkan", () => {
  it("di posisi kursor", () => {
    expect(sisipkan("Halo !", 5, 5, "{judul}")).toEqual({ teks: "Halo {judul}!", kursor: 12 });
  });
  it("menggantikan teks yang diseleksi", () => {
    expect(sisipkan("Cek LINK di bawah", 4, 8, "{daftar_link}")).toEqual({ teks: "Cek {daftar_link} di bawah", kursor: 17 });
  });
});
