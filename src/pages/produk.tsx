import { Package } from "lucide-react";
import { Link } from "react-router";
import { PageHeader } from "@/components/page-header";
import { ProdukCard } from "@/components/produk-card";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useProdukList } from "@/lib/produk";

export function ProdukPage() {
  const q = useProdukList();
  return (
    <>
      <PageHeader title="Produk" />
      {q.isPending ? (
        <ul className="flex flex-col gap-3" aria-label="Memuat produk">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="flex gap-3 rounded-xl border p-4">
              <Skeleton className="size-16 rounded-lg" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </li>
          ))}
        </ul>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Belum ada produk. Tempel link Shopee untuk mulai."
          action={
            <Button asChild>
              <Link to="/cek-link">Cek link</Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {q.data.map((p) => (
            <li key={p.id}>
              <ProdukCard produk={p} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
