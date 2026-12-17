import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "card" | "tint" | "baru" | "pernah" | "invalid" | "siap";

const TONE: Record<Tone, string> = {
  card: "bg-card text-muted-foreground",
  tint: "bg-tint text-tint-foreground",
  baru: "bg-status-baru-soft text-status-baru",
  pernah: "bg-status-pernah-soft text-status-pernah",
  invalid: "bg-status-invalid-soft text-status-invalid",
  siap: "bg-status-siap-soft text-status-siap",
};

/** Tab map arsip di tepi atas kiri kartu indeks (DESIGN v2 §5). Teks mono kecil. */
export function IndexTab({ tone = "card", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "relative z-[1] -mb-px inline-flex max-w-full items-center gap-1.5 truncate rounded-t-lg px-2.5 py-1 font-mono text-[11px] tracking-wide dark:shadow-[inset_1px_1px_0_var(--border),inset_-1px_0_0_var(--border)]",
        TONE[tone],
      )}
    >
      {children}
    </span>
  );
}

/**
 * Kartu indeks: IndexTab + kartu yang sudut kiri atasnya menyambung ke tab. Hanya untuk entitas arsip
 * (produk, hasil cek link, konten).
 */
export function IndexCard({
  tab,
  tone,
  className,
  children,
}: {
  tab: ReactNode;
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col items-start">
      <IndexTab tone={tone}>{tab}</IndexTab>
      <div className={cn("surface-card w-full rounded-tl-none p-4 md:p-5", className)}>{children}</div>
    </div>
  );
}

/** Kode arsip produk: "shopId · itemId". */
export function KodeProduk({ shopId, itemId, className }: { shopId: string; itemId: string; className?: string }) {
  return <span className={cn("font-mono text-xs tabular-nums", className)}>{`${shopId} · ${itemId}`}</span>;
}
