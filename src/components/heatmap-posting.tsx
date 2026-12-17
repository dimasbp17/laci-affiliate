import { formatTanggal, wibDateToInstant } from "@shared/lib/date";
import type { Dashboard } from "@shared/api-types";
import { NAMA_HARI } from "@shared/lib/statistik";
import { cn } from "@/lib/utils";

const HEAT = ["bg-heat-0", "bg-heat-1", "bg-heat-2", "bg-heat-3", "bg-heat-4"] as const;
const INISIAL_HARI = ["S", "S", "R", "K", "J", "S", "M"];

/** Heatmap kalender 6 minggu (kolom Senin–Minggu), streak, hari paling aktif, tabel alternatif. Dipakai Beranda & landing. */
export function HeatmapPosting({ d }: { d: Pick<Dashboard, "harian" | "streak" | "hariTeraktif"> }) {
  // Lengkapi minggu berjalan sampai Minggu dengan sel kosong (hari yang belum datang).
  const sel: ({ tanggal: string; jumlah: number } | null)[] = [...d.harian];
  while (sel.length % 7) sel.push(null);
  const adaPosting = d.harian.filter((h) => h.jumlah > 0);
  return (
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-8">
    <div className="flex flex-col gap-3">
    <div className="grid w-full max-w-fit grid-cols-[repeat(7,minmax(0,--spacing(9)))] gap-1.5 lg:grid-cols-[repeat(7,minmax(0,--spacing(7)))]" aria-hidden="true">
        {INISIAL_HARI.map((h, i) => (
          <span key={i} className="text-center font-mono text-[11px] text-muted-foreground">
            {h}
          </span>
        ))}
        {sel.map((h, i) =>
          h ? (
            <span
              key={h.tanggal}
              title={`${formatTanggal(wibDateToInstant(h.tanggal))}: ${h.jumlah ? `${h.jumlah} konten diposting` : "tidak ada posting"}`}
              className={cn(
                "aspect-square rounded-md",
                HEAT[Math.min(h.jumlah, 4)],
                i === d.harian.length - 1 && "ring-2 ring-primary ring-offset-2 ring-offset-background",
              )}
            />
          ) : (
            <span key={`kosong-${i}`} className="aspect-square rounded-md border border-dashed" />
          ),
        )}
      </div>
      <div className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground" aria-hidden="true">
        Sedikit
        {HEAT.map((c) => (
          <span key={c} className={cn("size-3 rounded-xs", c)} />
        ))}
        Banyak
      </div>
    </div>
    <div className="flex flex-col gap-4">
      <dl className="flex gap-6 sm:flex-col sm:gap-4">
        <div className="flex flex-col">
          <dt className="text-xs text-muted-foreground">Streak</dt>
          <dd className="font-display text-2xl font-semibold tabular-nums">{d.streak} hari</dd>
        </div>
        <div className="flex flex-col">
          <dt className="text-xs text-muted-foreground">Hari paling aktif</dt>
          <dd className="font-display text-2xl font-semibold">{d.hariTeraktif === null ? "—" : NAMA_HARI[d.hariTeraktif]}</dd>
        </div>
      </dl>
      <details className="text-sm">
        <summary className="w-fit cursor-pointer rounded text-xs text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring">
          Lihat sebagai tabel
        </summary>
        <table className="mt-2 w-full text-left text-xs">
          <caption className="sr-only">Konten diposting per hari, 6 minggu terakhir</caption>
          <thead>
            <tr className="text-muted-foreground">
              <th className="py-1 font-medium">Tanggal</th>
              <th className="py-1 text-right font-medium">Diposting</th>
            </tr>
          </thead>
          <tbody>
            {adaPosting.length === 0 ? (
              <tr className="border-t">
                <td colSpan={2} className="py-1 text-muted-foreground">
                  Belum ada posting dalam 6 minggu terakhir.
                </td>
              </tr>
            ) : (
              adaPosting.map((h) => (
                <tr key={h.tanggal} className="border-t">
                  <td className="py-1 font-mono">{formatTanggal(wibDateToInstant(h.tanggal))}</td>
                  <td className="py-1 text-right font-mono tabular-nums">{h.jumlah}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </details>
    </div>
  </div>
  );
}
