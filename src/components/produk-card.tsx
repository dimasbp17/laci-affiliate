import { Package } from "lucide-react";
import { Link } from "react-router";
import type { ProdukItem } from "@shared/api-types";
import { formatRupiah } from "@shared/lib/money";
import { IndexCard, KodeProduk } from "@/components/index-card";
import { KontenThumb } from "@/components/konten-thumb";
import { ringkasanTeks } from "@/lib/produk";

/** Kartu indeks produk DESIGN v2 §8: tab kode produk, thumbnail 72px, seluruh kartu menuju detail. */
export function ProdukCard({ produk: p }: { produk: ProdukItem }) {
  return (
    <Link
      to={`/produk/${p.id}`}
      className="group block rounded-2xl outline-none transition-transform duration-150 hover:-translate-y-px focus-visible:ring-3 focus-visible:ring-ring"
    >
      <IndexCard tab={<KodeProduk shopId={p.shopId} itemId={p.itemId} />} className="transition-shadow duration-150 group-hover:shadow-md">
        <div className="flex gap-3">
          {p.ringkasan.kontenTerbaruId ? (
            <KontenThumb kontenId={p.ringkasan.kontenTerbaruId} alt="" fallbackIcon={Package} className="size-18 shrink-0 rounded-xl" />
          ) : (
            <span className="flex size-18 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Package className="size-6" aria-hidden="true" />
            </span>
          )}
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="line-clamp-2 text-sm font-medium">{p.nama}</span>
            <span className="flex flex-wrap items-center gap-2">
              {p.harga !== null && <span className="text-sm font-semibold tabular-nums">{formatRupiah(p.harga)}</span>}
              {p.kategori && <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">{p.kategori}</span>}
            </span>
            <span className="text-xs text-muted-foreground">{ringkasanTeks(p.ringkasan)}</span>
          </span>
        </div>
      </IndexCard>
    </Link>
  );
}
