import { describe, expect, it } from "vitest";
import { isiTemplate } from "./template.ts";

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
