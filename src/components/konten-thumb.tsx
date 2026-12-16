import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Thumbnail dari Drive lewat proxy Worker (/api/konten/:id/thumbnail). Gagal (tidak ada thumbnail,
 * file hilang, akses dicabut) → ikon netral; pesan lengkapnya tampil di dialog konten.
 */
export function KontenThumb({
  kontenId,
  alt,
  fallbackIcon: Icon,
  large = false,
  className,
}: {
  kontenId: number;
  alt: string;
  fallbackIcon: LucideIcon;
  large?: boolean;
  className?: string;
}) {
  const [gagal, setGagal] = useState(false);
  if (gagal) {
    return (
      <span {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })} className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}>
        <Icon className="size-6" aria-hidden="true" />
      </span>
    );
  }
  return (
    <img
      src={`/api/konten/${kontenId}/thumbnail${large ? "?s=l" : ""}`}
      alt={alt}
      loading="lazy"
      onError={() => setGagal(true)}
      className={cn("bg-muted object-cover", className)}
    />
  );
}
