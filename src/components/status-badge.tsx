import { CircleAlert, CircleCheck, Clock, History, PencilLine, Send, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Pemetaan status DESIGN v2 §3. Warna selalu berpasangan dengan ikon + teks. */
export const STATUS = {
  baru: { label: "Baru", icon: CircleCheck, className: "bg-status-baru-soft text-status-baru" },
  sudah_ada: { label: "Pernah", icon: History, className: "bg-status-pernah-soft text-status-pernah" },
  tidak_valid: { label: "Link tidak valid", icon: CircleAlert, className: "bg-status-invalid-soft text-status-invalid" },
  draft: { label: "Draft", icon: PencilLine, className: "bg-muted text-muted-foreground" },
  siap: { label: "Siap posting", icon: Clock, className: "bg-status-siap-soft text-status-siap" },
  diposting: { label: "Diposting", icon: Send, className: "bg-status-baru-soft text-status-baru" },
} satisfies Record<string, { label: string; icon: LucideIcon; className: string }>;

export type Status = keyof typeof STATUS;

/** `label` untuk teks khusus, mis. "Pernah · 12 Des". */
export function StatusBadge({ status, label, className }: { status: Status; label?: string; className?: string }) {
  const { label: defaultLabel, icon: Icon, className: tone } = STATUS[status];
  return (
    <span
      className={cn("inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", tone, className)}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {label ?? defaultLabel}
    </span>
  );
}

/** Isi IndexTab kartu hasil cek: ikon + label status, tanpa bentuk badge. */
export function StatusLabel({ status, label }: { status: Status; label?: string }) {
  const { label: defaultLabel, icon: Icon } = STATUS[status];
  return (
    <>
      <Icon className="size-3.5" aria-hidden="true" />
      {label ?? defaultLabel}
    </>
  );
}
