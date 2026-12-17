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
