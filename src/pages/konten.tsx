import { ArrowLeft, ArrowRight, Clapperboard, LayoutGrid, Plus, Rows3, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState, type ComponentProps, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router";
import type { KontenHalaman } from "@shared/api-types";
import { KONTEN_STATUS, PLATFORM_LABEL, PLATFORMS } from "@shared/konten";
import { jumlahHalaman, parseKontenQuery, type KontenQuery } from "@shared/konten-filter";
import { DrawerLabel, drawerMetaClass } from "@/components/drawer-label";
import { KontenKartu, KontenTabel } from "@/components/konten-daftar";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState } from "@/components/states";
import { STATUS } from "@/components/status-badge";
import { TanggalPicker } from "@/components/tanggal-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAkunList, useKontenList, useTag } from "@/lib/konten";
import { cn } from "@/lib/utils";

export function KontenPage() {
  const [params] = useSearchParams();
  const raw = Object.fromEntries(params);
  const query = parseKontenQuery(raw);
  const q = useKontenList(raw);
  return (
    <>
      {/* Saat laci masih kosong, tombol buat ada di keadaan kosong (satu primary per layar). */}
      <PageHeader
        title="Konten"
        action={
          q.data && q.data.totalSemua > 0 ? (
            <Button asChild>
              <Link to="/konten/baru">
                <Plus aria-hidden="true" />
                Buat konten
              </Link>
            </Button>
          ) : undefined
        }
      />
      {q.isPending ? (
        <div className="surface-card flex flex-col divide-y" aria-label="Memuat konten">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 p-4">
              <Skeleton className="size-11 rounded-lg" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.totalSemua === 0 ? (
        <EmptyState
          icon={Clapperboard}
          title="Belum ada konten"
          description="Satu konten = satu video. Simpan file jadi, bahan mentah, link produk, dan catatan posting-nya di satu tempat."
          action={
            <Button asChild>
              <Link to="/konten/baru">
                <Plus aria-hidden="true" />
                Buat konten
              </Link>
            </Button>
          }
        />
      ) : (
        <DaftarKonten data={q.data} query={query} memuat={q.isPlaceholderData} />
      )}
    </>
  );
}

const SEMUA = "semua";

type Tampilan = "tabel" | "kartu";
const KUNCI_TAMPILAN = "laci-tampilan-konten";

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
 * Cari, filter, dan halaman. Semua disimpan di URL supaya tetap saat kembali dari detail; filternya dijalankan server.
 * Di HP filter selain cari dilipat di balik tombol Filter.
 */
function DaftarKonten({ data, query, memuat }: { data: KontenHalaman; query: KontenQuery; memuat: boolean }) {
  const tagList = useTag();
  const akunList = useAkunList().data ?? [];
  const [, setParams] = useSearchParams();
  const { cari, tag, status, platform, akun, dari, sampai, halaman } = query;
  const totalHalaman = jumlahHalaman(data.total, data.perHalaman);
  const jumlahFilter = [tag, status !== SEMUA, platform !== SEMUA, akun, dari, sampai].filter(Boolean).length;
  const adaFilter = Boolean(cari) || jumlahFilter > 0;
  const atasRef = useRef<HTMLElement>(null);
  const [tampilan, setTampilan] = useTampilan();
  const [filterTerbuka, setFilterTerbuka] = useState(jumlahFilter > 0);

  /** Ganti satu parameter. Ganti filter selalu kembali ke halaman 1. */
  const set = (key: keyof KontenQuery, value: string) =>
    setParams(
      (p) => {
        if (value && value !== SEMUA) p.set(key, value);
        else p.delete(key);
        if (key !== "halaman") p.delete("halaman");
        return p;
      },
      { replace: true },
    );

  /** Kosongkan semua filter; kotak cari dan pilihan tampilan tetap. */
  const resetFilter = () =>
    setParams(
      (p) => {
        for (const k of ["tag", "status", "platform", "akun", "dari", "sampai", "halaman"]) p.delete(k);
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

  // Halaman di URL melewati halaman terakhir (mis. konten baru dihapus): pindah ke halaman terakhir.
  useEffect(() => {
    if (!memuat && data.konten.length === 0 && data.total > 0) set("halaman", String(totalHalaman));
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
            {adaFilter ? `${data.total} dari ${data.totalSemua}` : `${data.totalSemua} konten`}
          </span>
        }
      >
        Laci konten
      </DrawerLabel>
      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              aria-label="Cari judul konten"
              placeholder="Cari judul konten"
              value={ketik}
              onChange={(e) => setKetik(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button
            variant="outline"
            aria-expanded={filterTerbuka}
            aria-controls="filter-konten"
            onClick={() => setFilterTerbuka((b) => !b)}
            className="shrink-0 md:hidden"
          >
            <SlidersHorizontal aria-hidden="true" />
            Filter{jumlahFilter > 0 && ` (${jumlahFilter})`}
          </Button>
          <ToggleGroup
            type="single"
            variant="outline"
            value={tampilan}
            onValueChange={(v) => v && setTampilan(v as Tampilan)}
            aria-label="Tampilan daftar"
            className="shrink-0"
          >
            <ToggleGroupItem value="tabel" aria-label="Tabel" title="Tabel" className="size-10 md:size-9">
              <Rows3 aria-hidden="true" />
            </ToggleGroupItem>
            <ToggleGroupItem value="kartu" aria-label="Kartu" title="Kartu" className="size-10 md:size-9">
              <LayoutGrid aria-hidden="true" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div id="filter-konten" className={cn("grid grid-cols-2 gap-2 md:grid md:grid-cols-3 lg:grid-cols-6", !filterTerbuka && "hidden")}>
          <FilterSelect
            label="Filter status"
            aktif={status !== SEMUA}
            onReset={() => set("status", "")}
            value={status}
            onValueChange={(v) => set("status", v)}
          >
            <SelectTrigger aria-label="Filter status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SEMUA}>Semua status</SelectItem>
              {KONTEN_STATUS.map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS[s].label}
                </SelectItem>
              ))}
            </SelectContent>
          </FilterSelect>
          <FilterSelect
            label="Filter tag"
            aktif={Boolean(tag)}
            onReset={() => set("tag", "")}
            value={tag || SEMUA}
            onValueChange={(v) => set("tag", v)}
          >
            <SelectTrigger aria-label="Filter tag" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SEMUA}>Semua tag</SelectItem>
              {/* Tag dari URL yang belum pernah dipakai tetap bisa tampil sebagai pilihan aktif. */}
              {tag && !tagList.some((t) => t.nama === tag) && <SelectItem value={tag}>{tag}</SelectItem>}
              {tagList.map((t) => (
                <SelectItem key={t.nama} value={t.nama}>
                  {t.nama}
                </SelectItem>
              ))}
            </SelectContent>
          </FilterSelect>
          <FilterSelect
            label="Filter platform posting"
            aktif={platform !== SEMUA}
            onReset={() => set("platform", "")}
            value={platform}
            onValueChange={(v) => set("platform", v)}
          >
            <SelectTrigger aria-label="Filter platform posting" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SEMUA}>Semua platform</SelectItem>
              {PLATFORMS.map((p) => (
                <SelectItem key={p} value={p}>
                  {PLATFORM_LABEL[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </FilterSelect>
          <FilterSelect
            label="Filter akun posting"
            aktif={Boolean(akun)}
            onReset={() => set("akun", "")}
            value={akun ? String(akun) : SEMUA}
            onValueChange={(v) => set("akun", v)}
          >
            <SelectTrigger aria-label="Filter akun posting" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SEMUA}>Semua akun</SelectItem>
              {akunList.map((a) => (
                <SelectItem key={a.id} value={String(a.id)}>
                  {a.namaAkun}
                </SelectItem>
              ))}
            </SelectContent>
          </FilterSelect>
          <TanggalFilter id="filter-dari" label="Diposting dari" value={dari} onChange={(v) => set("dari", v)} />
          <TanggalFilter id="filter-sampai" label="Sampai" value={sampai} onChange={(v) => set("sampai", v)} />
          {jumlahFilter > 0 && (
            <Button variant="ghost" onClick={resetFilter} className="col-span-2 justify-self-start md:col-span-3 lg:col-span-6">
              <X aria-hidden="true" />
              Reset filter ({jumlahFilter})
            </Button>
          )}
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
              <KontenTabel list={data.konten} />
            ) : (
              <ul className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4 lg:grid-cols-5">
                {data.konten.map((k, i) => (
                  <li key={k.id} className="animate-masuk" style={{ "--i": Math.min(i, 9) } as CSSProperties}>
                    <KontenKartu konten={k} aksi />
                  </li>
                ))}
              </ul>
            )}
          </div>
          {totalHalaman > 1 && (
            <nav aria-label="Halaman daftar konten" className="flex items-center justify-between gap-3 border-t pt-5">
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

/** Tanggal filter dengan label terlihat kecil di atas (pemilih tanggal tidak punya placeholder yang menjelaskan). */
/**
 * Select filter dengan tombol X di dalam kotak (menggantikan panah) saat filternya aktif.
 * X adalah tombol terpisah di atas trigger, bukan di dalamnya: tombol tidak boleh bersarang.
 */
function FilterSelect({ label, aktif, onReset, ...props }: ComponentProps<typeof Select> & { label: string; aktif: boolean; onReset: () => void }) {
  return (
    <div className="relative min-w-0">
      <Select {...props} />
      {aktif && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Kosongkan ${label.toLowerCase()}`}
          onClick={onReset}
          className="absolute top-1/2 right-1 size-8 -translate-y-1/2 bg-background hover:bg-muted md:size-7 dark:bg-input/30"
        >
          <X aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}

function TanggalFilter({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex min-w-0 gap-1">
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <TanggalPicker id={id} value={value} onChange={onChange} placeholder={label} />
      </div>
      {value && (
        <Button variant="ghost" size="icon" aria-label={`Kosongkan ${label.toLowerCase()}`} onClick={() => onChange("")}>
          <X aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
