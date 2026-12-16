import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Label laci DESIGN v2 §5: "01 · NAMA SEKSI" mono kapital + garis yang mengisi sisa lebar, aksi kecil opsional.
 * Menjadi judul seksi (h2); teks ditulis biasa, kapital lewat CSS supaya pembaca layar membaca normal.
 */
export function DrawerLabel({
  nomor,
  children,
  action,
  id,
  className,
}: {
  nomor: number;
  children: ReactNode;
  action?: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex min-h-6 items-center gap-3", className)}>
      <h2 id={id} className="shrink-0 font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
        <span className="tabular-nums">{String(nomor).padStart(2, "0")}</span> · {children}
      </h2>
      <span className="h-px flex-1 bg-border" aria-hidden="true" />
      {action}
    </div>
  );
}

/** Keterangan kecil di kanan DrawerLabel, mis. "3 konten". */
export const drawerMetaClass = "shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums";

/** Aksi kecil di kanan DrawerLabel, mis. "Lihat semua". */
export const drawerActionClass =
  "shrink-0 rounded-md text-xs font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring";
