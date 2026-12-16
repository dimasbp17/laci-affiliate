export const TIME_ZONE = "Asia/Jakarta";

const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
const full = new Intl.DateTimeFormat("id-ID", { timeZone: TIME_ZONE, day: "numeric", month: "short", year: "numeric" });
const short = new Intl.DateTimeFormat("id-ID", { timeZone: TIME_ZONE, day: "numeric", month: "short" });

/** Nomor hari kalender WIB (untuk selisih hari). */
const hariWIB = (d: Date) => Date.parse(ymd.format(d)) / 86_400_000;

/** Tanggal kalender WIB "YYYY-MM-DD" dari sebuah instan. */
export const toWIBDate = (d: Date | string = new Date()) => ymd.format(new Date(d));

/** "YYYY-MM-DD" (WIB) → instan pukul 00.00 WIB, untuk kolom tanggal di DB. */
export const wibDateToInstant = (date: string) => new Date(`${date}T00:00:00+07:00`);

/** Geser tanggal kalender "YYYY-MM-DD" sebanyak n hari. */
export function tambahHari(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Senin pada minggu tanggal itu (minggu dimulai Senin). */
export const awalMinggu = (date: string) => tambahHari(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));

export const awalBulan = (date: string) => `${date.slice(0, 8)}01`;

/** n tanggal berurutan yang berakhir di `akhir` (termasuk). */
export const deretHari = (akhir: string, n: number) => Array.from({ length: n }, (_, i) => tambahHari(akhir, i - n + 1));

/** "12 Des 2026" */
export const formatTanggal = (d: Date | string) => full.format(new Date(d));

/** "hari ini", "kemarin", "3 hari lalu", lalu "12 Des" (tahun ini) / "12 Des 2025". */
export function formatTanggalRelatif(d: Date | string, now: Date = new Date()): string {
  const date = new Date(d);
  const diff = hariWIB(now) - hariWIB(date);
  if (diff === 0) return "hari ini";
  if (diff === 1) return "kemarin";
  if (diff > 1 && diff < 7) return `${diff} hari lalu`;
  return ymd.format(date).slice(0, 4) === ymd.format(now).slice(0, 4) ? short.format(date) : full.format(date);
}
