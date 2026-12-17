import { Clapperboard, Film, ImageIcon, Loader2, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import type { Dashboard, KontenRingkas } from "@shared/api-types";
import { KONTEN_STATUS, type KontenStatus } from "@shared/konten";
import { formatNumber, formatRupiah } from "@shared/lib/money";
import { HeatmapPosting } from "@/components/heatmap-posting";
import { DrawerLabel, drawerActionClass, drawerMetaClass } from "@/components/drawer-label";
import { KontenKartu } from "@/components/konten-daftar";
import { KontenThumb } from "@/components/konten-thumb";
import { LemariLaci } from "@/components/lemari-laci";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/lib/auth";
import { errorMessage } from "@/lib/api";
import { useBuatKonten, useDashboard } from "@/lib/konten";
import { cn } from "@/lib/utils";

const jamWIB = () => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "numeric", hourCycle: "h23" }).format(new Date()));
const salam = (jam: number) => (jam < 4 ? "malam" : jam < 11 ? "pagi" : jam < 15 ? "siang" : jam < 18 ? "sore" : "malam");
const hariIniPanjang = () =>
  new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "short", year: "numeric" }).format(new Date());

/** Beranda DESIGN v2 §7: tempat bekerja (buat konten, antrian), statistik sebagai pendukung. */
export function BerandaPage() {
  const me = useMe();
  const q = useDashboard();
  return (
    <>
      <PageHeader title="Beranda" />
      <p className="-mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 md:-mt-1">
        <span className="font-medium">
          Selamat {salam(jamWIB())}, {me.nama.split(" ")[0]}
        </span>
        <span className="font-mono text-xs text-muted-foreground">{hariIniPanjang()}</span>
      </p>
      <PanelBuatKonten />
      {q.isPending ? (
        <BerandaSkeleton />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.jumlahKonten === 0 ? (
        <EmptyState
          icon={Clapperboard}
          title="Laci masih kosong"
          description="Satu konten = satu video. Mulai dengan menulis judulnya di panel atas."
        />
      ) : (
        <>
          <AntrianPosting siap={q.data.siap} />
          <div className="grid gap-8 md:gap-10 lg:grid-cols-5">
            <Ringkasan d={q.data} className="lg:col-span-3" />
            <KalenderPosting d={q.data} className="lg:col-span-2" />
          </div>
          <Komisi d={q.data} />
          <DraftTerbaru draft={q.data.draft} />
        </>
      )}
    </>
  );
}

/** Hero: satu-satunya panel tint di Beranda. Judul saja sudah cukup untuk membuat konten; file & link menyusul di detail. */
function PanelBuatKonten() {
  const navigate = useNavigate();
  const buat = useBuatKonten();
  const [judul, setJudul] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!judul.trim()) return void toast.error("Isi judul kontennya dulu, mis. Review lampu tidur.");
    buat.mutate(
      { judul },
      {
        onSuccess: ({ konten }) => navigate(`/konten/${konten.id}`),
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  }

  return (
    <section
      aria-labelledby="buat-label"
      className="relative overflow-hidden rounded-2xl bg-tint p-4 text-tint-foreground md:grid md:grid-cols-[minmax(0,1fr)_13rem] md:gap-8 md:p-7 lg:grid-cols-[minmax(0,1fr)_15rem]"
    >
      <div className="flex min-w-0 flex-col gap-4 md:gap-5">
        <DrawerLabel nomor={1} id="buat-label">
          Buat konten
        </DrawerLabel>
        <p className="max-w-xl font-display text-xl leading-snug font-semibold tracking-tight text-balance md:text-2xl">
          Video baru? Simpan di laci dulu, file dan link produknya menyusul.
        </p>
        <form onSubmit={submit} className="flex flex-col gap-2 rounded-2xl bg-card p-1.5 shadow-sm ring-1 ring-primary/15 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Clapperboard className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              aria-label="Judul konten"
              placeholder="Judul, mis. Review lampu tidur"
              maxLength={120}
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              className="h-11 border-0 bg-transparent pl-9 text-base shadow-none focus-visible:ring-0 md:h-11 dark:bg-transparent"
            />
          </div>
          <Button type="submit" disabled={buat.isPending} className="h-11 px-6 md:h-11">
            {buat.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {buat.isPending ? "Membuat…" : "Buat"}
          </Button>
        </form>
        <div className="flex flex-col gap-1 text-xs text-tint-foreground/80 sm:flex-row sm:flex-wrap sm:gap-x-4">
          <Link to="/konten/baru" className="w-fit rounded underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring">
            Isi lengkap dengan tag dan file
          </Link>
          <Link to="/cari" className="w-fit rounded underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring">
            Cek produk pernah dipakai di video mana
          </Link>
        </div>
      </div>
      <LemariLaci className="hidden h-full max-h-60 w-full self-center md:block" />
    </section>
  );
}

function AntrianPosting({ siap }: { siap: KontenRingkas[] }) {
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
            <Link to="/konten/baru">
              <Plus aria-hidden="true" />
              Buat konten
            </Link>
          </Button>
        </div>
      ) : (
        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
          {siap.map((k) => (
            <li key={k.id} className="w-32 shrink-0 snap-start md:w-40">
              <Link
                to={`/konten/${k.id}`}
                className="group flex flex-col gap-2 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                <KontenThumb
                  fileId={k.thumb?.id ?? null}
                  alt=""
                  fallbackIcon={k.thumb?.tipe === "foto" ? ImageIcon : Film}
                  className="aspect-9/16 w-full rounded-xl transition-transform duration-150 group-hover:-translate-y-px"
                />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium">{k.judul}</span>
                  <span className="truncate text-xs text-muted-foreground">{k.tag.length ? k.tag.join(" · ") : `${k.jumlahLink} link produk`}</span>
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
    ["Konten", d.jumlahKonten, d.kontenMingguIni ? `+${formatNumber(d.kontenMingguIni)} minggu ini` : "belum ada yang baru minggu ini"],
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

/** Bagian 05 Beranda: komisi dari catatan posting dan konten yang paling menghasilkan. */
function Komisi({ d }: { d: Dashboard }) {
  const { bulanIni, bulanLalu, total, terisi } = d.komisi;
  const beda = bulanIni - bulanLalu;
  return (
    <section aria-labelledby="komisi-label" className="flex flex-col gap-5">
      <DrawerLabel nomor={5} id="komisi-label" action={terisi > 0 && <span className={drawerMetaClass}>Dari {formatNumber(terisi)} posting</span>}>
        Komisi
      </DrawerLabel>
      {terisi === 0 ? (
        <p className="max-w-2xl text-sm text-muted-foreground">
          Belum ada komisi tercatat. Buka konten yang sudah diposting, lalu tekan <span className="font-medium text-foreground">Isi komisi</span> di
          kartu Posting. Angkanya ada di dashboard affiliate. Dari situ Laci menunjukkan video mana yang paling menghasilkan.
        </p>
      ) : (
        <div className="grid gap-8 md:gap-10 lg:grid-cols-5">
          <dl className="grid grid-cols-2 divide-x self-start lg:col-span-2">
            <div className="flex min-w-0 flex-col gap-1 pr-3 md:pr-5">
              <dt className="text-xs text-muted-foreground">Bulan ini</dt>
              <dd className="font-display text-3xl font-semibold tracking-tight tabular-nums md:text-4xl">{formatRupiah(bulanIni)}</dd>
              <dd className="text-xs text-muted-foreground">
                {beda === 0 ? "sama dengan bulan lalu" : `${beda > 0 ? "+" : "−"}${formatRupiah(Math.abs(beda))} dari bulan lalu`}
              </dd>
            </div>
            <div className="flex min-w-0 flex-col gap-1 pl-3 md:pl-5">
              <dt className="text-xs text-muted-foreground">Semua waktu</dt>
              <dd className="font-display text-3xl font-semibold tracking-tight tabular-nums md:text-4xl">{formatRupiah(total)}</dd>
              <dd className="text-xs text-muted-foreground">menurut tanggal posting</dd>
            </div>
          </dl>
          <div className="flex flex-col gap-3 lg:col-span-3">
            <p className="text-sm font-medium">Paling cuan</p>
            <ol className="divide-y rounded-xl border">
              {d.palingCuan.map((k, i) => (
                <li key={k.id}>
                  <Link
                    to={`/konten/${k.id}`}
                    className="flex items-center gap-3 rounded-xl p-2.5 outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring md:px-3"
                  >
                    <span className="w-4 shrink-0 text-center font-mono text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                    <KontenThumb
                      fileId={k.thumb?.id ?? null}
                      alt=""
                      fallbackIcon={k.thumb?.tipe === "foto" ? ImageIcon : Film}
                      className="aspect-square w-10 shrink-0 rounded-lg [&_svg]:size-4"
                    />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{k.judul}</span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums">{formatRupiah(k.komisi)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </section>
  );
}

function DraftTerbaru({ draft }: { draft: KontenRingkas[] }) {
  if (draft.length === 0) return null;
  return (
    <section aria-labelledby="draft-label" className="flex flex-col gap-4">
      <DrawerLabel
        nomor={6}
        id="draft-label"
        action={
          <Link to="/konten?status=draft" className={drawerActionClass}>
            Semua draft
          </Link>
        }
      >
        Draft terbaru
      </DrawerLabel>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 lg:grid-cols-6">
        {draft.map((k) => (
          <li key={k.id}>
            <KontenKartu konten={k} />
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
