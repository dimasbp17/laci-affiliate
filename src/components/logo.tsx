import { cn } from "@/lib/utils";

/**
 * Logomark Laci (DESIGN v2 §6): muka laci geometris, persegi membulat + satu garis + pegangan, garis 4 unit,
 * satu warna (currentColor = primary). Sama dengan public/icon.svg.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={cn("size-9 text-primary", className)}>
      <rect x="6" y="8" width="36" height="32" rx="8" fill="none" stroke="currentColor" strokeWidth="4" />
      <path d="M6 22h36" stroke="currentColor" strokeWidth="4" />
      <path d="M19 31h10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, size = "md" }: { className?: string; size?: "md" | "lg" }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark className={size === "lg" ? "size-14" : "size-8"} />
      <span className={cn("font-display font-semibold tracking-tight", size === "lg" ? "text-4xl" : "text-xl")}>Laci</span>
    </span>
  );
}
