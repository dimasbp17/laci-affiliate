import { ArrowLeft, ArrowRight, LayoutGrid, Package, Rows3, Search, SearchX } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router";
import { FILTER_KONTEN, FILTER_KONTEN_LABEL, jumlahHalaman, parseProdukQuery, type ProdukHalaman, type ProdukQuery } from "@shared/produk-filter";
import { DrawerLabel, drawerMetaClass } from "@/components/drawer-label";
import { PageHeader } from "@/components/page-header";
import { ProdukCard } from "@/components/produk-card";
import { ProdukTabel } from "@/components/produk-tabel";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useKategori, useProdukList } from "@/lib/produk";
import { cn } from "@/lib/utils";

export function ProdukPage() {
  const [params] = useSearchParams();
  const query = parseProdukQuery(Object.fromEntries(params));
  const q = useProdukList(query);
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
      ) : q.data.totalSemua === 0 ? (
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
        <DaftarProduk data={q.data} query={query} memuat={q.isPlaceholderData} />
      )}
    </>
  );
}

const SEMUA_KATEGORI = "semua";

type Tampilan = "tabel" | "kartu";
const KUNCI_TAMPILAN = "laci-tampilan-produk";

/** Pilihan tabel/kartu, diingat per browser. Default tabel. */
function useTampilan() {
  const [t, setT] = useState<Tampilan>(() => (localStorage.getItem(KUNCI_TAMPILAN) === "kartu" ? "kartu" : "tabel"));
  const ganti = (v: Tampilan) => {
    setT(v);
    localStorage.setItem(KUNCI_TAMPILAN, v);
  };
  return [t, ganti] as const;
}

/**
 * Cari, filter kategori & status konten, dan halaman. Semua disimpan di URL supaya tetap saat kembali dari
 * detail; filternya dijalankan server.
 */
function DaftarProduk({ data, query, memuat }: { data: ProdukHalaman; query: ProdukQuery; memuat: boolean }) {
  const kategoriList = useKategori();
  const [, setParams] = useSearchParams();
  const { cari, kategori, konten, halaman } = query;
  const totalHalaman = jumlahHalaman(data.total, data.perHalaman);
  const adaFilter = Boolean(cari || kategori || konten !== "semua");
  const atasRef = useRef<HTMLElement>(null);
  const [tampilan, setTampilan] = useTampilan();

  /** Ganti satu parameter. Ganti filter selalu kembali ke halaman 1. */
  const set = (key: string, value: string) =>
    setParams(
      (p) => {
        if (value) p.set(key, value);
        else p.delete(key);
        if (key !== "halaman") p.delete("halaman");
        return p;
      },
      { replace: true },
    );

  // Kotak cari: URL (dan request) baru diperbarui setelah berhenti mengetik 300 ms.
  const [ketik, setKetik] = useState(cari);
  useEffect(() => {
    if (ketik.trim() === cari) return;
    const t = setTimeout(() => set("cari", ketik.trim()), 300);
    return () => clearTimeout(t);
  });

  // Halaman di URL melewati halaman terakhir (mis. produk baru dihapus): pindah ke halaman terakhir.
  useEffect(() => {
    if (!memuat && data.produk.length === 0 && data.total > 0) set("halaman", String(totalHalaman));
  });

  const keHalaman = (h: number) => {
    set("halaman", h > 1 ? String(h) : "");
    atasRef.current?.scrollIntoView({ block: "start" });
  };

  return (
    <section ref={atasRef} aria-labelledby="daftar-label" className="flex scroll-mt-24 flex-col gap-5">
      <DrawerLabel
        nomor={1}
        id="daftar-label"
        action={
          <span aria-live="polite" className={drawerMetaClass}>
            {adaFilter ? `${data.total} dari ${data.totalSemua}` : `${data.totalSemua} produk`}
          </span>
        }
      >
        Laci produk
      </DrawerLabel>
      <div className="flex flex-col gap-2 md:flex-row">
        <div className="flex gap-2 md:contents">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              aria-label="Cari nama produk"
              placeholder="Cari nama produk"
              value={ketik}
              onChange={(e) => setKetik(e.target.value)}
              className="pl-9"
            />
          </div>
          <ToggleGroup
            type="single"
            variant="outline"
            value={tampilan}
            onValueChange={(v) => v && setTampilan(v as Tampilan)}
            aria-label="Tampilan daftar"
            className="shrink-0 md:order-last"
          >
            <ToggleGroupItem value="tabel" aria-label="Tabel" title="Tabel" className="size-10 md:size-9">
              <Rows3 aria-hidden="true" />
            </ToggleGroupItem>
            <ToggleGroupItem value="kartu" aria-label="Kartu" title="Kartu" className="size-10 md:size-9">
              <LayoutGrid aria-hidden="true" />
            </ToggleGroupItem>
          </ToggleGroup>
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
      {data.total === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Tidak ada yang cocok"
          description="Coba kata lain atau longgarkan filternya."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setKetik("");
                setParams({}, { replace: true });
              }}
            >
              Hapus filter
            </Button>
          }
        />
      ) : (
        <>
          <div aria-busy={memuat} className={cn("transition-opacity", memuat && "opacity-60")}>
            {tampilan === "tabel" ? (
              <ProdukTabel list={data.produk} />
            ) : (
              <ul className="grid gap-5 md:grid-cols-2">
                {data.produk.map((p, i) => (
                  <li key={p.id} className="animate-masuk" style={{ "--i": Math.min(i, 9) } as CSSProperties}>
                    <ProdukCard produk={p} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          {totalHalaman > 1 && (
            <nav aria-label="Halaman daftar produk" className="flex items-center justify-between gap-3 border-t pt-5">
              <Button variant="outline" disabled={halaman <= 1 || memuat} onClick={() => keHalaman(halaman - 1)}>
                <ArrowLeft aria-hidden="true" />
                Sebelumnya
              </Button>
              <span className="font-mono text-xs text-muted-foreground">
                Halaman {Math.min(halaman, totalHalaman)} dari {totalHalaman}
              </span>
              <Button variant="outline" disabled={halaman >= totalHalaman || memuat} onClick={() => keHalaman(halaman + 1)}>
                Berikutnya
                <ArrowRight aria-hidden="true" />
              </Button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
