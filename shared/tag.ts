/** Tag konten (mis. "lampu", "kamar tidur"): pengelompokan pengganti entitas produk. */

export const MAX_TAG = 10;
export const MAX_PANJANG_TAG = 30;

/** Huruf kecil, tanpa # di depan, spasi dirapikan, maks 30 karakter. Kosong → null. */
export function normalisasiTag(raw: string): string | null {
  const t = raw
    .replace(/^[\s#]+/, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
    .slice(0, MAX_PANJANG_TAG)
    .trim();
  return t || null;
}

/** Normalisasi banyak tag sekaligus: yang kosong dibuang, duplikat digabung, urutan pertama dipertahankan. */
export function daftarTag(raw: readonly string[]): string[] {
  const hasil: string[] = [];
  for (const r of raw) {
    const t = normalisasiTag(r);
    if (t && !hasil.includes(t)) hasil.push(t);
  }
  return hasil;
}

/** Teks ketikan "lampu, #kamar tidur" → daftar tag. Pemisahnya koma atau baris baru (tag boleh berspasi). */
export const pecahTag = (teks: string) => daftarTag(teks.split(/[,\n]/));
