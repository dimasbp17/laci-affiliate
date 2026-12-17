import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** Ilustrasi lemari laci: laci tengah terbuka, tiga kartu indeks (status konten) naik saat halaman dibuka. Dekoratif. */
export function LemariLaci({ className }: { className?: string }) {
  const kartu = [
    { x: 58, rot: -10, soft: "var(--muted)", warna: "var(--muted-foreground)", label: "DRAFT" },
    { x: 92, rot: 0, soft: "var(--status-siap-soft)", warna: "var(--status-siap)", label: "SIAP" },
    { x: 126, rot: 10, soft: "var(--status-baru-soft)", warna: "var(--status-baru)", label: "DIPOSTING" },
  ];
  const garis = { stroke: "currentColor", strokeOpacity: 0.22, strokeWidth: 2 };
  return (
    <svg viewBox="0 0 240 220" aria-hidden="true" className={cn("text-primary", className)}>
      <rect x="40" y="12" width="160" height="200" rx="18" fill="var(--card)" fillOpacity="0.45" {...garis} />
      <rect x="56" y="26" width="128" height="34" rx="9" fill="var(--card)" {...garis} />
      <path d="M106 43h28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      {kartu.map((k, i) => (
        <g key={k.label} className="animate-hero" style={{ "--i": i + 1 } as CSSProperties}>
          <g transform={`rotate(${k.rot} ${k.x + 28} 130)`}>
            <rect x={k.x} y="56" width="56" height="70" rx="6" fill="var(--card)" {...garis} />
            <rect x={k.x} y="46" width={Math.min(k.label.length * 5.4 + 10, 56)} height="14" rx="4" fill={k.soft} />
            <text x={k.x + 5} y="56.5" fontSize="8" fontWeight="600" fontFamily="var(--font-mono)" fill={k.warna}>
              {k.label}
            </text>
            <path d={`M${k.x + 8} 72h36M${k.x + 8} 82h26`} stroke="currentColor" strokeOpacity="0.25" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        </g>
      ))}
      <rect x="44" y="104" width="152" height="56" rx="12" fill="var(--card)" {...garis} />
      <path d="M104 132h32" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <rect x="56" y="170" width="128" height="30" rx="9" fill="var(--card)" {...garis} />
      <path d="M108 185h24" stroke="currentColor" strokeOpacity="0.5" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
