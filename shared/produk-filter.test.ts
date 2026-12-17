import { describe, expect, it } from "vitest";
import { jumlahHalaman, parseProdukQuery } from "./produk-filter.ts";

describe("parseProdukQuery", () => {
  it("default kalau kosong", () => expect(parseProdukQuery({})).toEqual({ cari: "", kategori: "", konten: "semua", halaman: 1 }));
  it("membaca nilai valid", () =>
    expect(parseProdukQuery({ cari: "  kaos ", kategori: "Fashion", konten: "tanpa_konten", halaman: "3" })).toEqual({
      cari: "kaos",
      kategori: "Fashion",
      konten: "tanpa_konten",
      halaman: 3,
    }));
  it("nilai rusak jatuh ke default", () => {
    const q = parseProdukQuery({ konten: "ngawur", halaman: "-2" });
    expect(q.konten).toBe("semua");
    expect(q.halaman).toBe(1);
    expect(parseProdukQuery({ halaman: "abc" }).halaman).toBe(1);
    expect(parseProdukQuery({ halaman: "1.5" }).halaman).toBe(1);
  });
});

describe("jumlahHalaman", () => {
  it("minimal satu halaman", () => expect(jumlahHalaman(0)).toBe(1));
  it("pembulatan ke atas", () => {
    expect(jumlahHalaman(20)).toBe(1);
    expect(jumlahHalaman(21)).toBe(2);
  });
});
