import { Film, ImageIcon, Play } from "lucide-react";
import type { KontenFile } from "@shared/api-types";
import { KontenThumb } from "@/components/konten-thumb";
import { cn } from "@/lib/utils";

/** Grid file DESIGN v2: tanpa bingkai, 9:16 video / 1:1 foto, Play di tengah video, nama file mono di bawah. */
export function FileTile({ file, onOpen }: { file: KontenFile; onOpen: () => void }) {
  const video = file.tipe === "video";
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex w-full flex-col gap-2 rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring"
    >
      <span className={cn("relative block w-full overflow-hidden rounded-xl", video ? "aspect-9/16" : "aspect-square")}>
        <KontenThumb
          fileId={file.id}
          alt={file.namaFile}
          fallbackIcon={video ? Film : ImageIcon}
          className="size-full transition-transform duration-200 group-hover:scale-[1.02]"
        />
        {video && (
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <span className="flex size-11 items-center justify-center rounded-full bg-background/90 text-foreground">
              <Play className="size-5 fill-current" />
            </span>
          </span>
        )}
      </span>
      <span className="truncate font-mono text-[11px] text-muted-foreground">{file.namaFile}</span>
    </button>
  );
}
