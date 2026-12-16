import { CircleAlert, RefreshCw, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";

/** Keadaan kosong DESIGN.md §6: ikon besar netral + satu kalimat + satu aksi. */
export function EmptyState({ icon: Icon, title, action }: { icon: LucideIcon; title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed px-4 py-10 text-center">
      <Icon className="size-12 text-muted-foreground" aria-hidden="true" />
      <p className="max-w-xs text-sm text-muted-foreground">{title}</p>
      {action}
    </div>
  );
}

/**
 * Kartu error dengan pesan manusiawi + "Coba lagi". `error` boleh ApiError (pesan dari server,
 * termasuk langkah perbaikan untuk error Google) atau teks biasa.
 */
export function ErrorState({ error, onRetry, action }: { error: unknown; onRetry?: () => void; action?: ReactNode }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border p-4">
      <div className="flex items-start gap-2">
        <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
        <p className="text-sm">{typeof error === "string" ? error : errorMessage(error)}</p>
      </div>
      {action ??
        (onRetry && (
          <Button variant="outline" onClick={onRetry}>
            <RefreshCw aria-hidden="true" />
            Coba lagi
          </Button>
        ))}
    </div>
  );
}
