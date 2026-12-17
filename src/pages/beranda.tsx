import { Film, ImageIcon, Package, Plus } from "lucide-react";
import { useState, type ClipboardEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import type { Dashboard, KontenSiap } from "@shared/api-types";
import { KONTEN_STATUS, type KontenStatus } from "@shared/konten";
import { formatNumber } from "@shared/lib/money";
import { HeatmapPosting } from "@/components/heatmap-posting";
import { DrawerLabel, drawerActionClass, drawerMetaClass } from "@/components/drawer-label";
import { KontenThumb } from "@/components/konten-thumb";
import { PageHeader } from "@/components/page-header";
import { ProdukCard } from "@/components/produk-card";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/lib/auth";
import { useDashboard } from "@/lib/konten";
import { useProdukList } from "@/lib/produk";
import { cn } from "@/lib/utils";

const jamWIB = () => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "numeric", hourCycle: "h23" }).format(new Date()));
const salam = (jam: number) => (jam < 4 ? "malam" : jam < 11 ? "pagi" : jam < 15 ? "siang" : jam < 18 ? "sore" : "malam");
const hariIniPanjang = () =>
  new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "short", year: "numeric" }).format(new Date());

/** Beranda DESIGN v2 §7: tempat bekerja (cek link, antrian), statistik sebagai pendukung. */
export function BerandaPage() {
  const me = useMe();
  const q = useDashboard();
  return (
    <>
      <PageHeader title="Beranda" logoOnly />
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">
          Selamat {salam(jamWIB())}, {me.nama.split(" ")[0]}
        </h1>
        <p className="font-mono text-xs text-muted-foreground">{hariIniPanjang()}</p>
      </div>
      <PanelCekLink />
      {q.isPending ? (
        <BerandaSkeleton />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.jumlahProduk === 0 ? (
        <EmptyState icon={Package} title="Laci masih kosong" description="Tempel link Shopee di atas untuk menyimpan produk pertamamu." />
      ) : (
        <>
          <AntrianPosting siap={q.data.siap} />
          <div className="grid gap-8 md:gap-10 lg:grid-cols-5">
            <Ringkasan d={q.data} className="lg:col-span-3" />
            <KalenderPosting d={q.data} className="lg:col-span-2" />
          </div>
          <ProdukTerbaru />
        </>
      )}
    </>
  );
}

/** Hero: satu-satunya panel tint di Beranda. Menempel banyak link langsung membuka halaman Cek link. */
function PanelCekLink() {
  const navigate = useNavigate();
  const [teks, setTeks] = useState("");
  const buka = (t: string) => t.trim() && navigate("/cek-link", { state: { teks: t } });

  function tempel(e: ClipboardEvent<HTMLInputElement>) {
    const t = e.clipboardData.getData("text");
    // Input satu baris membuang baris baru; banyak link → langsung ke Cek link dengan teks utuh.
    if (/\r?\n/.test(t.trim())) {
      e.preventDefault();
      buka(t);
    }
  }

  return (
    <section aria-labelledby="cek-link-label" className="flex flex-col gap-4 rounded-2xl bg-tint p-4 text-tint-foreground md:gap-5 md:p-7">
      <DrawerLabel nomor={1} id="cek-link-label">
        Cek link
      </DrawerLabel>
      <p className="max-w-2xl font-display text-xl leading-snug font-semibold tracking-tight text-balance md:text-2xl">
        Tempel link Shopee, Laci kasih tahu kalau produknya pernah kamu buat.
      </p>
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          buka(teks);
        }}
      >
        <Input
          aria-label="Link Shopee"
          inputMode="url"
          placeholder="https://shopee.co.id/…"
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          onPaste={tempel}
          className="h-12 text-base md:h-12"
        />
        <Button type="submit" className="h-12 px-6 md:h-12">
          Cek
        </Button>
      </form>
    </section>
  );
}

function AntrianPosting({ siap }: { siap: KontenSiap[] }) {
  return (
    <section aria-labelledby="antrian-label" className="flex flex-col gap-4">
      <DrawerLabel
        nomor={2}
        id="antrian-label"
        action={
          siap.length > 0 && (
            <span className={drawerMetaClass}>{siap.length} siap</span>
          )
        }
      >
        Antrian posting
      </DrawerLabel>
      {siap.length === 0 ? (
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">Belum ada konten yang siap diposting.</p>
          <Button asChild variant="outline">
            <Link to="/produk">
              <Plus aria-hidden="true" />
              Tambah konten
            </Link>
          </Button>
        </div>
      ) : (
        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
          {siap.map((k) => (
            <li key={k.id} className="w-32 shrink-0 snap-start md:w-40">
              <Link
                to={`/produk/${k.produkId}`}
                className="group flex flex-col gap-2 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                <KontenThumb
                  kontenId={k.id}
                  alt={`${k.tipe === "video" ? "Video" : "Foto"} ${k.produkNama}`}
                  fallbackIcon={k.tipe === "video" ? Film : ImageIcon}
                  label={k.namaFile}
                  className="aspect-9/16 w-full rounded-xl transition-transform duration-150 group-hover:-translate-y-px"
                />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium">{k.produkNama}</span>
                  <span className="truncate text-xs text-muted-foreground">{k.akunNama ?? "Belum pilih akun"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function selisih(ini: number, lalu: number, pembanding: string) {
  const d = ini - lalu;
  return d === 0 ? `sama dengan ${pembanding}` : `${d > 0 ? "+" : "−"}${formatNumber(Math.abs(d))} dari ${pembanding}`;
}

const SEGMEN: Record<KontenStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-muted-foreground/40" },
  siap: { label: "Siap posting", className: "bg-status-siap" },
  diposting: { label: "Diposting", className: "bg-status-baru" },
};

/** Strip tanpa kartu: 3 angka besar dipisah garis + bar proporsi status konten. */
function Ringkasan({ d, className }: { d: Dashboard; className?: string }) {
  const total = KONTEN_STATUS.reduce((n, s) => n + d.konten[s], 0);
  const angka: [string, number, string][] = [
    ["Produk", d.jumlahProduk, d.produkMingguIni ? `+${formatNumber(d.produkMingguIni)} minggu ini` : "belum ada yang baru minggu ini"],
    ["Diposting minggu ini", d.minggu.ini, selisih(d.minggu.ini, d.minggu.lalu, "minggu lalu")],
    ["Diposting bulan ini", d.bulan.ini, selisih(d.bulan.ini, d.bulan.lalu, "bulan lalu")],
  ];
  return (
    <section aria-labelledby="ringkasan-label" className={cn("flex flex-col gap-5", className)}>
      <DrawerLabel nomor={3} id="ringkasan-label">
        Ringkasan
      </DrawerLabel>
      <dl className="grid grid-cols-3 divide-x">
        {angka.map(([label, nilai, keterangan]) => (
          <div key={label} className="flex flex-col gap-1 px-3 first:pl-0 last:pr-0 md:px-5">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-display text-4xl font-semibold tracking-tight tabular-nums md:text-5xl">{formatNumber(nilai)}</dd>
            <dd className="text-xs text-muted-foreground">{keterangan}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-3">
        <p className="text-sm font-medium">
          {formatNumber(total)} konten <span className="font-normal text-muted-foreground">menurut status</span>
        </p>
        {total > 0 && (
          <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
            {KONTEN_STATUS.filter((s) => d.konten[s] > 0).map((s) => (
              <span key={s} className={cn("h-full first:rounded-l-full last:rounded-r-full", SEGMEN[s].className)} style={{ flexGrow: d.konten[s] }} />
            ))}
          </div>
        )}
        <ul className="flex flex-wrap gap-x-5 gap-y-1">
          {KONTEN_STATUS.map((s) => (
            <li key={s} className="flex items-center gap-2 text-xs">
              <span className={cn("size-2.5 rounded-full", SEGMEN[s].className)} aria-hidden="true" />
              <span className="text-muted-foreground">{SEGMEN[s].label}</span>
              <span className="font-mono font-medium tabular-nums">{formatNumber(d.konten[s])}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Bagian 04 Beranda: kalender konsistensi posting. */
function KalenderPosting({ d, className }: { d: Dashboard; className?: string }) {
  return (
    <section aria-labelledby="konsistensi-label" className={cn("flex flex-col gap-5", className)}>
      <DrawerLabel nomor={4} id="konsistensi-label">
        Konsistensi
      </DrawerLabel>
      <HeatmapPosting d={d} />
    </section>
  );
}

function ProdukTerbaru() {
  const q = useProdukList();
  const list = q.data?.produk.slice(0, 4) ?? [];
  if (list.length === 0) return null;
  return (
    <section aria-labelledby="produk-terbaru-label" className="flex flex-col gap-4">
      <DrawerLabel
        nomor={5}
        id="produk-terbaru-label"
        action={
          <Link to="/produk" className={drawerActionClass}>
            Semua produk
          </Link>
        }
      >
        Produk terbaru
      </DrawerLabel>
      <ul className="grid gap-4 md:grid-cols-2">
        {list.map((p) => (
          <li key={p.id}>
            <ProdukCard produk={p} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function BerandaSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-label="Memuat beranda">
      <div className="flex gap-3 overflow-hidden">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="aspect-9/16 w-32 shrink-0 rounded-xl md:w-40" />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
