import { Clapperboard, Film, ImageIcon } from "lucide-react";
import { Link } from "react-router";
import type { KontenRingkas } from "@shared/api-types";
import { PLATFORM_LABEL } from "@shared/konten";
import { formatTanggalRelatif } from "@shared/lib/date";
import { KontenThumb } from "@/components/konten-thumb";
import { StatusBadge } from "@/components/status-badge";
import { cn } from "@/lib/utils";

/** Chip tag; dengan `link`, membuka daftar konten yang difilter tag itu. */
export function TagChip({ nama, link = false }: { nama: string; link?: boolean }) {
  const cls = "inline-flex min-h-6 items-center rounded-full bg-muted px-2.5 text-xs text-muted-foreground";
  if (!link) return <span className={cls}>{nama}</span>;
  return (
    <Link
      to={`/konten?tag=${encodeURIComponent(nama)}`}
      className={cn(cls, "outline-none hover:bg-tint hover:text-tint-foreground focus-visible:ring-3 focus-visible:ring-ring")}
    >
      {nama}
    </Link>
  );
}

/** "Diposting 2 hari lalu · TikTok" / "Belum diposting". */
export function postingTeks(k: KontenRingkas) {
  const p = k.postingTerakhir;
  if (!p) return "Belum diposting";
  return [`Diposting ${formatTanggalRelatif(p.tanggal)}`, p.akunNama ?? (p.platform && PLATFORM_LABEL[p.platform])].filter(Boolean).join(" · ");
}

function Thumb({ k, className }: { k: KontenRingkas; className: string }) {
  if (!k.thumb) {
    return (
      <span className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}>
        <Clapperboard className="size-6" strokeWidth={1.5} aria-hidden="true" />
      </span>
    );
  }
  return <KontenThumb fileId={k.thumb.id} alt="" fallbackIcon={k.thumb.tipe === "video" ? Film : ImageIcon} className={className} />;
}

const th = "px-4 py-3 text-left text-xs font-medium text-muted-foreground";
const td = "px-4 py-3 align-middle";

/**
 * Daftar konten sebagai tabel padat. Di HP kolom link dan posting disembunyikan; status pindah ke bawah judul.
 * Satu baris = satu tautan: link judul diregangkan menutupi seluruh baris.
 */
export function KontenTabel({ list }: { list: KontenRingkas[] }) {
  return (
    <div className="surface-card overflow-hidden">
      <table className="w-full table-fixed text-sm">
        <thead className="border-b">
          <tr>
            <th scope="col" className={th}>
              Konten
            </th>
            <th scope="col" className={`${th} hidden w-36 md:table-cell`}>
              Status
            </th>
            <th scope="col" className={`${th} hidden w-24 text-right md:table-cell`}>
              Link
            </th>
            <th scope="col" className={`${th} hidden w-52 lg:table-cell`}>
              Posting terakhir
            </th>
          </tr>
        </thead>
        <tbody>
          {list.map((k) => (
            <tr key={k.id} className="relative border-b transition-colors last:border-b-0 hover:bg-muted/60 has-[a:focus-visible]:bg-muted/60">
              <td className={td}>
                <div className="flex min-w-0 items-center gap-3">
                  <Thumb k={k} className="size-11 shrink-0 rounded-lg" />
                  <div className="flex min-w-0 flex-col gap-1">
                    <Link
                      to={`/konten/${k.id}`}
                      className="truncate font-medium outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline"
                    >
                      {k.judul}
                    </Link>
                    <span className="truncate text-xs text-muted-foreground">{k.tag.length ? k.tag.join(" · ") : `${k.jumlahFile} file`}</span>
                    <StatusBadge status={k.status} className="md:hidden" />
                  </div>
                </div>
              </td>
              <td className={`${td} hidden md:table-cell`}>
                <StatusBadge status={k.status} />
              </td>
              <td className={`${td} hidden text-right font-mono text-xs tabular-nums md:table-cell`}>{k.jumlahLink}</td>
              <td className={`${td} hidden truncate text-xs text-muted-foreground lg:table-cell`}>{postingTeks(k)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Kartu konten untuk tampilan grid: thumbnail 9:16 + status, judul dua baris, keterangan posting. */
export function KontenKartu({ konten: k }: { konten: KontenRingkas }) {
  return (
    <Link to={`/konten/${k.id}`} className="group flex flex-col gap-2 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring">
      <span className="relative block overflow-hidden rounded-xl">
        <Thumb k={k} className="aspect-9/16 w-full transition-transform duration-200 group-hover:scale-[1.02]" />
        <StatusBadge status={k.status} className="absolute top-2 left-2" />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="line-clamp-2 text-sm font-medium">{k.judul}</span>
        <span className="truncate text-xs text-muted-foreground">{postingTeks(k)}</span>
      </span>
    </Link>
  );
}
