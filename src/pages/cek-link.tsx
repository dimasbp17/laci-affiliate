import { Film, ImageIcon, Loader2 } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { toast } from "sonner";
import type { HasilCek } from "@shared/api-types";
import { formatTanggalRelatif } from "@shared/lib/date";
import { MAX_CEK_LINKS, type ProdukCreateInput } from "@shared/schemas";
import { linkAffiliateDari } from "@shared/shopee";
import { DrawerLabel } from "@/components/drawer-label";
import { IndexCard, KodeProduk } from "@/components/index-card";
import { KontenThumb } from "@/components/konten-thumb";
import { PageHeader } from "@/components/page-header";
import { ProdukFields } from "@/components/produk-fields";
import { ErrorState } from "@/components/states";
import { STATUS } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/api";
import {
  FORM_KOSONG,
  ringkasanTeks,
  useCekLink,
  useKategori,
  useSimpanProduk,
  validasiProduk,
  type ProdukForm,
  type ProdukFormErrors,
} from "@/lib/produk";

type Baru = Extract<HasilCek, { status: "baru" }>;
type Pernah = Extract<HasilCek, { status: "sudah_ada" }>;
type TidakValid = Extract<HasilCek, { status: "tidak_valid" }>;
const keyOf = (h: { shopId: string; itemId: string }) => `${h.shopId}.${h.itemId}`;
/** Isian awal: kalau yang ditempel link affiliate, kolom link affiliate langsung terisi. */
const formAwal = (h: Baru): ProdukForm => ({ ...FORM_KOSONG, linkAffiliate: linkAffiliateDari(h.link) ?? "" });
/** Masuk bertahap 30ms per baris, maksimal 10 baris (DESIGN v2 §9). */
const stagger = (i: number) => ({ "--i": Math.min(i, 9) }) as CSSProperties;

function Tab({ status, label }: { status: keyof typeof STATUS; label?: string }) {
  const { icon: Icon, label: def } = STATUS[status];
  return (
    <>
      <Icon className="size-3.5" aria-hidden="true" />
      {label ?? def}
    </>
  );
}

export function CekLinkPage() {
  const location = useLocation();
  const [params] = useSearchParams();
  // Dari panel cek link di Beranda (state) atau link yang dibagikan (?teks=).
  const awal = (location.state as { teks?: string } | null)?.teks ?? params.get("teks") ?? "";
  const [teks, setTeks] = useState(awal);
  const cek = useCekLink();
  const simpan = useSimpanProduk();
  const kategoriList = useKategori();
  // Isian per produk baru, disimpan per key supaya tidak hilang saat cek ulang.
  const [forms, setForms] = useState<Record<string, ProdukForm>>({});
  const [errors, setErrors] = useState<Record<string, ProdukFormErrors>>({});
  /** Key baris yang sedang disimpan, atau "semua". */
  const [menyimpan, setMenyimpan] = useState<string | null>(null);

  const sudahJalan = useRef(false);
  useEffect(() => {
    if (awal.trim() && !sudahJalan.current) {
      sudahJalan.current = true;
      cek.mutate(awal);
    }
  }, [awal, cek]);

  const hasil = cek.data?.hasil;
  const baru = hasil?.filter((h): h is Baru => h.status === "baru") ?? [];
  const jumlah = (s: HasilCek["status"]) => hasil?.filter((h) => h.status === s).length ?? 0;

  function jalankanCek(e?: FormEvent) {
    e?.preventDefault();
    cek.mutate(teks);
  }

  function simpanBaris(rows: Baru[], penanda: string) {
    const payload: ProdukCreateInput[] = [];
    const nextErrors = { ...errors };
    for (const row of rows) {
      const { input, errors: rowErrors } = validasiProduk(forms[keyOf(row)] ?? formAwal(row));
      if (rowErrors) nextErrors[keyOf(row)] = rowErrors;
      else {
        delete nextErrors[keyOf(row)];
        payload.push({ ...input, shopId: row.shopId, itemId: row.itemId });
      }
    }
    setErrors(nextErrors);
    if (payload.length < rows.length) {
      toast.error("Lengkapi isian yang ditandai merah dulu.");
      return;
    }
    setMenyimpan(penanda);
    simpan.mutate(payload, {
      onSuccess: (d) => {
        toast.success(d.produk.length === 1 ? "Produk disimpan" : `${d.produk.length} produk disimpan`);
        // Cek ulang supaya produk yang baru disimpan tampil sebagai "Pernah".
        cek.mutate(teks);
      },
      onError: (err) => toast.error(errorMessage(err)),
      onSettled: () => setMenyimpan(null),
    });
  }

  const sibuk = cek.isPending || simpan.isPending;

  return (
    <>
      <PageHeader title="Cek link" />

      <form onSubmit={jalankanCek} aria-labelledby="tempel-label" className="flex flex-col gap-4 rounded-2xl bg-tint p-4 text-tint-foreground md:p-7">
        <DrawerLabel nomor={1} id="tempel-label">
          Tempel link
        </DrawerLabel>
        <label htmlFor="teks" className="font-display text-xl leading-snug font-semibold tracking-tight md:text-2xl">
          Pernah dibuat atau belum? Tempel link Shopee di sini.
        </label>
        <Textarea
          id="teks"
          rows={4}
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          placeholder={"https://shopee.co.id/…\nhttps://s.shopee.co.id/…"}
          aria-describedby="teks-bantuan"
          className="min-h-28 text-base"
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p id="teks-bantuan" className="text-xs text-muted-foreground">
            Satu link per baris, maksimal {MAX_CEK_LINKS}. Link pendek dan link affiliate juga bisa.
          </p>
          <Button type="submit" variant={baru.length >= 2 ? "outline" : "default"} disabled={sibuk || !teks.trim()} className="sm:px-6">
            {cek.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {cek.isPending ? "Mengecek…" : "Cek link"}
          </Button>
        </div>
      </form>

      {cek.isError && <ErrorState error={cek.error} onRetry={() => jalankanCek()} />}

      {hasil && (
        <section aria-labelledby="hasil-label" className="flex flex-col gap-5">
          <DrawerLabel nomor={2} id="hasil-label">
            Hasil cek
          </DrawerLabel>
          <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm" aria-live="polite">
            <span>
              <strong className="font-display text-2xl font-semibold tabular-nums">{hasil.length}</strong> link
            </span>
            <span className="text-status-baru">
              <strong className="font-display text-2xl font-semibold tabular-nums">{jumlah("baru")}</strong> baru
            </span>
            <span className="text-status-pernah">
              <strong className="font-display text-2xl font-semibold tabular-nums">{jumlah("sudah_ada")}</strong> pernah
            </span>
            <span className="text-status-invalid">
              <strong className="font-display text-2xl font-semibold tabular-nums">{jumlah("tidak_valid")}</strong> tidak valid
            </span>
          </p>
          <ul className="flex flex-col gap-5">
            {hasil.map((h, i) => {
              if (h.status === "tidak_valid") return <HasilTidakValid key={`x-${h.link}`} hasil={h} i={i} />;
              if (h.status === "sudah_ada") return <HasilPernah key={keyOf(h)} hasil={h} i={i} />;
              const key = keyOf(h);
              return (
                <li key={key} className="animate-masuk" style={stagger(i)}>
                  <IndexCard tone="baru" tab={<Tab status="baru" />}>
                    <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8">
                      <Identitas judul={h.link} kode={<KodeProduk shopId={h.shopId} itemId={h.itemId} className="text-muted-foreground" />} />
                      <div className="flex flex-col gap-4">
                      <ProdukFields
                        idPrefix={`p${key}`}
                        value={forms[key] ?? formAwal(h)}
                        onChange={(patch) => setForms((f) => ({ ...f, [key]: { ...(f[key] ?? formAwal(h)), ...patch } }))}
                        errors={errors[key]}
                        kategoriList={kategoriList}
                      />
                      <Button variant="outline" disabled={sibuk} onClick={() => simpanBaris([h], key)} className="md:self-end">
                        {menyimpan === key && <Loader2 className="animate-spin" aria-hidden="true" />}
                        {menyimpan === key ? "Menyimpan…" : "Simpan"}
                      </Button>
                      </div>
                    </div>
                  </IndexCard>
                </li>
              );
            })}
          </ul>

          {baru.length >= 2 && (
            <div className="sticky bottom-20 z-10 -mx-4 bg-background px-4 py-3 md:bottom-0 md:mx-0 md:px-0">
              <Button disabled={sibuk} onClick={() => simpanBaris(baru, "semua")} className="w-full md:w-auto">
                {menyimpan === "semua" && <Loader2 className="animate-spin" aria-hidden="true" />}
                {menyimpan === "semua" ? "Menyimpan…" : `Simpan semua produk baru (${baru.length})`}
              </Button>
            </div>
          )}
        </section>
      )}
    </>
  );
}

function Identitas({ judul, kode, meta }: { judul: string; kode?: ReactNode; meta?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="line-clamp-2 text-sm font-medium break-all">{judul}</p>
      {kode}
      {meta && <p className="text-xs text-muted-foreground">{meta}</p>}
    </div>
  );
}

function HasilPernah({ hasil: h, i }: { hasil: Pernah; i: number }) {
  const p = h.produk;
  const tanggal = formatTanggalRelatif(p.ringkasan.terakhirDiposting ?? p.createdAt);
  return (
    <li className="animate-masuk" style={stagger(i)}>
      <IndexCard tone="pernah" tab={<Tab status="sudah_ada" label={`Pernah · ${tanggal}`} />}>
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <Identitas
              judul={p.nama}
              kode={<KodeProduk shopId={p.shopId} itemId={p.itemId} className="text-muted-foreground" />}
              meta={ringkasanTeks(p.ringkasan)}
            />
            {h.kontenTerbaru.length > 0 && (
              <ul className="flex gap-2" aria-label="Konten yang sudah ada">
                {h.kontenTerbaru.map((k) => (
                  <li key={k.id}>
                    <KontenThumb
                      kontenId={k.id}
                      alt={k.tipe === "video" ? "Video" : "Foto"}
                      fallbackIcon={k.tipe === "video" ? Film : ImageIcon}
                      className="aspect-9/16 w-12 rounded-lg md:w-14"
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Button asChild variant="outline" className="md:self-center">
            <Link to={`/produk/${p.id}`}>Lihat riwayat</Link>
          </Button>
        </div>
      </IndexCard>
    </li>
  );
}

function HasilTidakValid({ hasil: h, i }: { hasil: TidakValid; i: number }) {
  return (
    <li className="animate-masuk" style={stagger(i)}>
      <IndexCard tone="invalid" tab={<Tab status="tidak_valid" />}>
        <div className="flex flex-col gap-2">
          <Identitas judul={h.link} />
          <details className="text-sm">
            <summary className="w-fit cursor-pointer rounded text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring">Kenapa?</summary>
            <p className="mt-2 text-muted-foreground">{h.alasan}</p>
          </details>
        </div>
      </IndexCard>
    </li>
  );
}
