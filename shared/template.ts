import { formatRupiah } from "./lib/money.ts";

export const TEMPLATE_PLACEHOLDERS = ["{nama_produk}", "{harga}", "{link}"] as const;

/** Isi placeholder template caption dari data produk. Link affiliate diutamakan, harga kosong → teks kosong. */
export function isiTemplate(
  isi: string,
  p: { nama: string; harga: number | null; linkAffiliate: string | null; linkAsli: string },
): string {
  return isi
    .replaceAll("{nama_produk}", p.nama)
    .replaceAll("{harga}", p.harga === null ? "" : formatRupiah(p.harga))
    .replaceAll("{link}", p.linkAffiliate ?? p.linkAsli);
}
