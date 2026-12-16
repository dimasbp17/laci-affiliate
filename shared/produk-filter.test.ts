import { describe, expect, it } from "vitest";
import type { ProdukItem } from "./api-types.ts";
import { filterProduk, type FilterProduk } from "./produk-filter.ts";

const produk = (id: number, nama: string, kategori: string | null, jumlahKonten: number, belumDiposting: number, terakhir: string | null) =>
  ({ id, nama, kategori, ringkasan: { jumlahKonten, belumDiposting, terakhirDiposting: terakhir, akun: null, kontenTerbaruId: null } }) as ProdukItem;

const list = [
  produk(1, "Kaos Polos", "Fashion", 0, 0, null),
  produk(2, "Hoodie Oversize", "Fashion", 2, 2, null),
  produk(3, "Botol Minum", "Rumah", 3, 1, "2026-12-15T17:00:00.000Z"),
  produk(4, "Serum Wajah", null, 1, 0, "2026-12-01T17:00:00.000Z"),
];
const ids = (f: Partial<FilterProduk>) => filterProduk(list, { cari: "", kategori: "", konten: "semua", ...f }).map((p) => p.id);

describe("filterProduk", () => {
  it("tanpa filter: semua, urutan tetap", () => expect(ids({})).toEqual([1, 2, 3, 4]));
  it("cari nama, tanpa beda huruf besar", () => expect(ids({ cari: "  KAOS " })).toEqual([1]));
  it("kategori", () => expect(ids({ kategori: "Fashion" })).toEqual([1, 2]));
  it("status konten", () => {
    expect(ids({ konten: "tanpa_konten" })).toEqual([1]);
    expect(ids({ konten: "belum_diposting" })).toEqual([2, 3]);
    expect(ids({ konten: "sudah_diposting" })).toEqual([3, 4]);
  });
  it("gabungan", () => expect(ids({ kategori: "Fashion", konten: "belum_diposting", cari: "hood" })).toEqual([2]));
});
