export const TEMPLATE_PLACEHOLDERS = ["{judul}", "{tag}", "{daftar_link}"] as const;

/**
 * Isi placeholder template caption dari data konten:
 * {judul} → judul konten, {tag} → "#lampu #kamartidur", {daftar_link} → link produk satu per baris (kosong kalau belum ada).
 */
export function isiTemplate(isi: string, k: { judul: string; tag: readonly string[]; link: readonly string[] }): string {
  return isi
    .replaceAll("{judul}", k.judul)
    .replaceAll("{tag}", k.tag.map((t) => `#${t.replace(/\s+/g, "")}`).join(" "))
    .replaceAll("{daftar_link}", k.link.join("\n"));
}

/** Label tombol sisip di form template. */
export const PLACEHOLDER_LABEL: Record<(typeof TEMPLATE_PLACEHOLDERS)[number], string> = {
  "{judul}": "Judul",
  "{tag}": "Tag",
  "{daftar_link}": "Daftar link",
};

/** Contoh siap pakai saat membuat template baru; pengguna tinggal mengganti kata-katanya. */
export const TEMPLATE_CONTOH = [
  {
    nama: "Review singkat",
    isi: "Lagi nyobain {judul}, ternyata sebagus itu dan worth it banget! 😍\nYang penasaran, langsung cek produknya di keranjang kuning ya! 🛒\n\n{tag}",
  },
  {
    nama: "Racun Shopee",
    isi: "Racun hari ini: {judul} ✨\nMumpung masih ada promonya, langsung checkout di keranjang kuning sebelum kehabisan! 🛒\n\n{tag}",
  },
  {
    nama: "Rekomendasi barang",
    isi: "Rekomendasi {judul} yang lagi sering aku pakai.\nBeneran ngebantu banget, cek detail & harganya langsung di keranjang bawah ya! 👇\n\n{tag}",
  },
] as const;

/** Sisipkan `sisip` menggantikan seleksi [mulai, akhir); kursor diletakkan tepat setelahnya. */
export function sisipkan(teks: string, mulai: number, akhir: number, sisip: string) {
  return { teks: teks.slice(0, mulai) + sisip + teks.slice(akhir), kursor: mulai + sisip.length };
}
