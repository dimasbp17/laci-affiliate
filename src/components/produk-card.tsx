import { Package } from "lucide-react";
import { KontenThumb } from "@/components/konten-thumb";
import { Link } from "react-router";
import type { ProdukItem } from "@shared/api-types";
import { formatRupiah } from "@shared/lib/money";
import { ringkasanTeks } from "@/lib/produk";

/** Kartu produk DESIGN.md §6. Seluruh kartu menuju detail. */
export function ProdukCard({ produk: p }: { produk: ProdukItem }) {
  return (
    <Link
      to={`/produk/${p.id}`}
      className="flex gap-3 rounded-xl border p-4 outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring"
    >
      {p.ringkasan.kontenTerbaruId ? (
        <KontenThumb kontenId={p.ringkasan.kontenTerbaruId} alt="" fallbackIcon={Package} className="size-16 shrink-0 rounded-lg" />
      ) : (
        <span className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Package className="size-6" aria-hidden="true" />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="line-clamp-2 text-sm font-medium">{p.nama}</span>
        <span className="flex flex-wrap items-center gap-2">
          {p.harga !== null && <span className="text-sm tabular-nums">{formatRupiah(p.harga)}</span>}
          {p.kategori && <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">{p.kategori}</span>}
        </span>
        <span className="text-xs text-muted-foreground">{ringkasanTeks(p.ringkasan)}</span>
      </span>
    </Link>
  );
}
