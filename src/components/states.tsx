import { CircleAlert, RefreshCw, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";

/** Keadaan kosong DESIGN v2 §8: ikon 40px di kotak tint + judul pendek + satu kalimat + satu aksi. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-tint text-tint-foreground">
        <Icon className="size-10" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <p className="font-display text-lg font-semibold">{title}</p>
      {description && <p className="max-w-xs text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

/**
 * Error dengan pesan manusiawi + "Coba lagi". `error` boleh ApiError (pesan dari server,
 * termasuk langkah perbaikan untuk error Google) atau teks biasa.
 */
export function ErrorState({ error, onRetry, action }: { error: unknown; onRetry?: () => void; action?: ReactNode }) {
  return (
    <div role="alert" className="surface-card flex flex-col items-start gap-3 p-4 md:p-5">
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
