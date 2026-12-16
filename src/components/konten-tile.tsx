import { Film, ImageIcon, Play } from "lucide-react";
import type { Konten } from "@shared/api-types";
import { PLATFORM_LABEL } from "@shared/konten";
import { formatTanggalRelatif } from "@shared/lib/date";
import { KontenThumb } from "@/components/konten-thumb";
import { StatusBadge } from "@/components/status-badge";
import { cn } from "@/lib/utils";

/** Kotak di grid konten DESIGN.md §6: 9:16 video, 1:1 foto, badge status, ikon Play untuk video. */
export function KontenTile({ konten: k, onOpen }: { konten: Konten; onOpen: () => void }) {
  const video = k.tipe === "video";
  const akun = [k.akunNama, k.platform && PLATFORM_LABEL[k.platform]].filter(Boolean).join(" · ");
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full flex-col gap-2 rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring"
    >
      <span className={cn("relative block w-full overflow-hidden rounded-lg", video ? "aspect-9/16" : "aspect-square")}>
        <KontenThumb kontenId={k.id} alt={k.namaFile} fallbackIcon={video ? Film : ImageIcon} className="size-full" />
        <StatusBadge status={k.status} className="absolute top-2 left-2" />
        {video && (
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <span className="flex size-11 items-center justify-center rounded-full bg-background text-foreground">
              <Play className="size-5" />
            </span>
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-xs font-medium">{akun || "Belum pilih akun"}</span>
        <span className="text-xs text-muted-foreground">
          {k.tanggalPosting ? `Diposting ${formatTanggalRelatif(k.tanggalPosting)}` : "Belum diposting"}
        </span>
      </span>
    </button>
  );
}
