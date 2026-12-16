import { Package, Search, SearchX } from "lucide-react";
import type { CSSProperties } from "react";
import { Link, useSearchParams } from "react-router";
import type { ProdukItem } from "@shared/api-types";
import { FILTER_KONTEN, FILTER_KONTEN_LABEL, filterProduk, type FilterKonten } from "@shared/produk-filter";
import { DrawerLabel, drawerMetaClass } from "@/components/drawer-label";
import { PageHeader } from "@/components/page-header";
import { ProdukCard } from "@/components/produk-card";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useKategori, useProdukList } from "@/lib/produk";

export function ProdukPage() {
  const q = useProdukList();
  return (
    <>
      <PageHeader title="Produk" />
      {q.isPending ? (
        <ul className="grid gap-5 md:grid-cols-2" aria-label="Memuat produk">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="surface-card flex gap-4 p-4 md:p-5">
              <Skeleton className="size-18 rounded-xl" />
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
          title="Belum ada produk"
          description="Tempel link Shopee di Cek link, lalu simpan produknya ke laci."
          action={
            <Button asChild>
              <Link to="/cek-link">Cek link</Link>
            </Button>
          }
        />
      ) : (
        <DaftarProduk list={q.data} />
      )}
    </>
  );
}

const SEMUA_KATEGORI = "semua";

/** Cari, filter kategori & status konten. Disimpan di URL supaya tetap saat kembali dari detail. */
function DaftarProduk({ list }: { list: ProdukItem[] }) {
  const kategoriList = useKategori();
  const [params, setParams] = useSearchParams();
  const cari = params.get("cari") ?? "";
  const kategori = params.get("kategori") ?? "";
  const kontenParam = params.get("konten") as FilterKonten | null;
  const konten = kontenParam && FILTER_KONTEN.includes(kontenParam) ? kontenParam : "semua";
  const hasil = filterProduk(list, { cari, kategori, konten });
  const adaFilter = Boolean(cari || kategori || konten !== "semua");

  const set = (key: string, value: string) =>
    setParams(
      (p) => {
        if (value) p.set(key, value);
        else p.delete(key);
        return p;
      },
      { replace: true },
    );

  return (
    <section aria-labelledby="daftar-label" className="flex flex-col gap-5">
      <DrawerLabel
        nomor={1}
        id="daftar-label"
        action={
          <span aria-live="polite" className={drawerMetaClass}>{adaFilter ? `${hasil.length} dari ${list.length}` : `${list.length} produk`}</span>
        }
      >
        Laci produk
      </DrawerLabel>
      <div className="flex flex-col gap-2 md:flex-row">
        <div className="relative md:flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Cari nama produk"
            placeholder="Cari nama produk"
            value={cari}
            onChange={(e) => set("cari", e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 md:flex">
          <Select value={kategori || SEMUA_KATEGORI} onValueChange={(v) => set("kategori", v === SEMUA_KATEGORI ? "" : v)}>
            <SelectTrigger aria-label="Filter kategori" className="w-full md:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SEMUA_KATEGORI}>Semua kategori</SelectItem>
              {kategoriList.map((k) => (
                <SelectItem key={k} value={k}>
                  {k}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={konten} onValueChange={(v) => set("konten", v === "semua" ? "" : v)}>
            <SelectTrigger aria-label="Filter status konten" className="w-full md:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FILTER_KONTEN.map((f) => (
                <SelectItem key={f} value={f}>
                  {FILTER_KONTEN_LABEL[f]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {hasil.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Tidak ada yang cocok"
          description="Coba kata lain atau longgarkan filternya."
          action={
            <Button variant="outline" onClick={() => setParams({}, { replace: true })}>
              Hapus filter
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-5 md:grid-cols-2">
          {hasil.map((p, i) => (
            <li key={p.id} className="animate-masuk" style={{ "--i": Math.min(i, 9) } as CSSProperties}>
              <ProdukCard produk={p} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
