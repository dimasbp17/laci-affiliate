import type { ProdukItem } from "./api-types.ts";

export const FILTER_KONTEN = ["semua", "tanpa_konten", "belum_diposting", "sudah_diposting"] as const;
export type FilterKonten = (typeof FILTER_KONTEN)[number];
export const FILTER_KONTEN_LABEL: Record<FilterKonten, string> = {
  semua: "Semua konten",
  tanpa_konten: "Belum ada konten",
  belum_diposting: "Ada konten belum diposting",
  sudah_diposting: "Sudah diposting",
};

export interface FilterProduk {
  cari: string;
  kategori: string;
  konten: FilterKonten;
}

/** Filter daftar produk di sisi klien (daftar sudah urut terbaru dari server). */
export function filterProduk(list: ProdukItem[], f: FilterProduk): ProdukItem[] {
  const cari = f.cari.trim().toLowerCase();
  return list.filter((p) => {
    const r = p.ringkasan;
    if (cari && !p.nama.toLowerCase().includes(cari)) return false;
    if (f.kategori && p.kategori !== f.kategori) return false;
    if (f.konten === "tanpa_konten") return r.jumlahKonten === 0;
    if (f.konten === "belum_diposting") return r.belumDiposting > 0;
    if (f.konten === "sudah_diposting") return r.terakhirDiposting !== null;
    return true;
  });
}
