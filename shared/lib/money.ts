const nf = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** 45000 → "45.000" */
export const formatNumber = (value: number) => nf.format(value);

/** 45000 → "Rp45.000" (DESIGN.md §9: titik ribuan, tanpa spasi, tanpa desimal). */
export const formatRupiah = (value: number) => `Rp${nf.format(value)}`;

/** Angka dari teks bebas ("Rp45.000", "45000"). null kalau tidak ada digit / terlalu besar. */
export function parseRupiahInput(text: string): number | null {
  const digits = text.replace(/\D/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isSafeInteger(n) ? n : null;
}
