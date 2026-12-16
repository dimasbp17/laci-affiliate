import { tambahHari } from "./date.ts";

/** Hari kalender sebulan lalu (tanggal sama, dipotong ke akhir bulan): 31 Mar → 28/29 Feb. */
export function hariSamaBulanLalu(date: string): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const akhirBulanLalu = new Date(Date.UTC(y, m - 1, 0)).getUTCDate();
  const bulanLalu = new Date(Date.UTC(y, m - 2, Math.min(d, akhirBulanLalu)));
  return bulanLalu.toISOString().slice(0, 10);
}

/** Jumlah posting dalam rentang tanggal [dari, sampai] (inklusif). */
export function jumlahRentang(perHari: Map<string, number>, dari: string, sampai: string): number {
  let n = 0;
  for (const [t, j] of perHari) if (t >= dari && t <= sampai) n += j;
  return n;
}

/**
 * Hari berturut-turut dengan posting, berakhir hari ini. Belum posting hari ini tidak memutus streak:
 * hitungan dimulai dari kemarin.
 */
export function streakPosting(perHari: Map<string, number>, hariIni: string): number {
  let t = (perHari.get(hariIni) ?? 0) > 0 ? hariIni : tambahHari(hariIni, -1);
  let n = 0;
  while ((perHari.get(t) ?? 0) > 0) {
    n++;
    t = tambahHari(t, -1);
  }
  return n;
}

/** Hari dalam minggu dengan posting terbanyak (0 = Senin … 6 = Minggu); null kalau belum ada posting. */
export function hariTeraktif(harian: { tanggal: string; jumlah: number }[]): number | null {
  const total = [0, 0, 0, 0, 0, 0, 0];
  for (const { tanggal, jumlah } of harian) total[(new Date(`${tanggal}T00:00:00Z`).getUTCDay() + 6) % 7]! += jumlah;
  const max = Math.max(...total);
  return max > 0 ? total.indexOf(max) : null;
}

export const NAMA_HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"] as const;
