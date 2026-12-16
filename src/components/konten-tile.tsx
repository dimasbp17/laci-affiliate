import { Film, ImageIcon, Play } from "lucide-react";
import type { Konten } from "@shared/api-types";
import { PLATFORM_LABEL } from "@shared/konten";
import { formatTanggalRelatif } from "@shared/lib/date";
import { KontenThumb } from "@/components/konten-thumb";
import { StatusBadge } from "@/components/status-badge";
import { cn } from "@/lib/utils";

/** Grid konten DESIGN v2: tanpa bingkai, 9:16 video / 1:1 foto, badge kiri atas, Play di tengah, nama akun di atas gradien tipis. */
export function KontenTile({ konten: k, onOpen }: { konten: Konten; onOpen: () => void }) {
  const video = k.tipe === "video";
  const akun = [k.akunNama, k.platform && PLATFORM_LABEL[k.platform]].filter(Boolean).join(" · ");
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex w-full flex-col gap-2 rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring"
    >
      <span className={cn("relative block w-full overflow-hidden rounded-xl", video ? "aspect-9/16" : "aspect-square")}>
        <KontenThumb
          kontenId={k.id}
          alt={k.namaFile}
          label={video ? undefined : k.namaFile}
          fallbackIcon={video ? Film : ImageIcon}
          className="size-full transition-transform duration-200 group-hover:scale-[1.02]"
        />
        <StatusBadge status={k.status} className="absolute top-2 left-2" />
        {video && (
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <span className="flex size-11 items-center justify-center rounded-full bg-background/90 text-foreground">
              <Play className="size-5 fill-current" />
            </span>
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-ink/80 to-transparent px-2.5 pt-8 pb-2 text-ink-foreground">
          <span className="block truncate text-xs font-medium">{akun || "Belum pilih akun"}</span>
        </span>
      </span>
      <span className="font-mono text-[11px] text-muted-foreground">
        {k.tanggalPosting ? `Diposting ${formatTanggalRelatif(k.tanggalPosting)}` : "Belum diposting"}
      </span>
    </button>
  );
}
