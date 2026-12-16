import { cn } from "@/lib/utils";

/** Monogram Laci: laci dengan pegangan, satu warna (currentColor = primary). DESIGN.md §7. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={cn("size-9 text-primary", className)}>
      <rect x="6" y="9" width="36" height="30" rx="6" fill="none" stroke="currentColor" strokeWidth="4" />
      <path d="M6 24h36" stroke="currentColor" strokeWidth="4" />
      <path d="M19 31.5h10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, size = "md" }: { className?: string; size?: "md" | "lg" }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark className={size === "lg" ? "size-14" : "size-8"} />
      <span className={cn("font-bold tracking-tight", size === "lg" ? "text-3xl" : "text-lg")}>Laci</span>
    </span>
  );
}
