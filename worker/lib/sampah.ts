/**
 * Apa yang dibuang ke Sampah Drive saat konten dihapus dengan pilihan "pindahkan file ke sampah".
 * - File yang juga ditempel ke konten lain dilewati, supaya konten itu tidak kehilangan file-nya.
 * - Folder konten ikut dibuang hanya kalau folder itu milik konten ini sendiri (bukan folder bersama hasil
 *   migrasi v1) dan tidak ada file yang dilewati: membuang folder ikut membuang semua isinya.
 */
export function rencanaSampah(fileIds: readonly string[], dipakaiLain: ReadonlySet<string>, folder: { id: string | null; lama: boolean }) {
  const unik = [...new Set(fileIds)];
  const file = unik.filter((id) => !dipakaiLain.has(id));
  const dilewati = unik.length - file.length;
  return { file, dilewati, folder: folder.id && !folder.lama && dilewati === 0 ? folder.id : null };
}
