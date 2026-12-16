export const TIME_ZONE = "Asia/Jakarta";

const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
const full = new Intl.DateTimeFormat("id-ID", { timeZone: TIME_ZONE, day: "numeric", month: "short", year: "numeric" });
const short = new Intl.DateTimeFormat("id-ID", { timeZone: TIME_ZONE, day: "numeric", month: "short" });

/** Nomor hari kalender WIB (untuk selisih hari). */
const hariWIB = (d: Date) => Date.parse(ymd.format(d)) / 86_400_000;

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
