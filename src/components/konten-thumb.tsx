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
  label,
  className,
}: {
  /** null = langsung tampilan pengganti (contoh di landing, tanpa memanggil API). */
  kontenId: number | null;
  alt: string;
  fallbackIcon: LucideIcon;
  large?: boolean;
  /** Teks kecil di bawah ikon pengganti (mis. nama file) untuk kotak besar. */
  label?: string;
  className?: string;
}) {
  const [gagal, setGagal] = useState(false);
  if (gagal || kontenId === null) {
    return (
      <span
        {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
        className={cn("flex flex-col items-center justify-center gap-2 bg-muted px-2 text-muted-foreground", className)}
      >
        <Icon className="size-6" strokeWidth={1.5} aria-hidden="true" />
        {label && <span className="w-full truncate text-center font-mono text-[11px]">{label}</span>}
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
