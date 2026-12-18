import { Loader2, Plus, X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import type { HasilCariLink } from "@shared/api-types";
import { formatTanggalRelatif } from "@shared/lib/date";
import { MAX_CEK_LINKS } from "@shared/shopee";
import { DrawerLabel } from "@/components/drawer-label";
import { IndexCard, KodeProduk } from "@/components/index-card";
import { PageHeader } from "@/components/page-header";
import { ErrorState } from "@/components/states";
import { StatusBadge, StatusLabel as Tab } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCariLink } from "@/lib/konten";

type Dipakai = Extract<HasilCariLink, { status: "dipakai" }>;
/** Masuk bertahap 30ms per baris, maksimal 10 baris (DESIGN v2 §9). */
const stagger = (i: number) => ({ "--i": Math.min(i, 9) }) as CSSProperties;

/** Cari link: produk ini pernah ditempel di video mana saja? Satu atau banyak link sekaligus. */
export function CariLinkPage() {
  const location = useLocation();
  const [params] = useSearchParams();
  // Dari panel di Beranda (state) atau tautan "juga dipakai di N video lain" (?teks=).
  const awal = (location.state as { teks?: string } | null)?.teks ?? params.get("teks") ?? "";
  const [teks, setTeks] = useState(awal);
  const cari = useCariLink();

  const sudahJalan = useRef(false);
  useEffect(() => {
    if (awal.trim() && !sudahJalan.current) {
      sudahJalan.current = true;
      cari.mutate(awal);
    }
  });

  const teksRef = useRef<HTMLTextAreaElement>(null);
  /** Kosongkan isian dan hasil, lalu siap tempel lagi. */
  function hapus() {
    setTeks("");
    cari.reset();
    teksRef.current?.focus();
  }

  function submit(e?: FormEvent) {
    e?.preventDefault();
    cari.mutate(teks);
  }

  const hasil = cari.data?.hasil;
  const jumlah = (s: HasilCariLink["status"]) => hasil?.filter((h) => h.status === s).length ?? 0;

  return (
    <>
      <PageHeader title="Cari link" />
      <form onSubmit={submit} aria-labelledby="tempel-label" className="flex flex-col gap-4 rounded-2xl bg-tint p-4 text-tint-foreground md:p-7">
        <DrawerLabel nomor={1} id="tempel-label">
          Tempel link
        </DrawerLabel>
        <label htmlFor="teks" className="font-display text-xl leading-snug font-semibold tracking-tight md:text-2xl">
          Produk ini pernah dipakai di video mana? Tempel link Shopee di sini.
        </label>
        <Textarea
          ref={teksRef}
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
          <div className="flex gap-2 sm:shrink-0">
            <Button type="button" variant="ghost" onClick={hapus} disabled={cari.isPending || (!teks && !cari.data && !cari.isError)} className="flex-1 sm:flex-none">
              <X aria-hidden="true" />
              Hapus
            </Button>
            <Button type="submit" disabled={cari.isPending || !teks.trim()} className="flex-1 sm:flex-none sm:px-6">
              {cari.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {cari.isPending ? "Mencari…" : "Cari"}
            </Button>
          </div>
        </div>
      </form>

      {cari.isError && <ErrorState error={cari.error} onRetry={() => submit()} />}

      {hasil && (
        <section aria-labelledby="hasil-label" className="flex flex-col gap-5">
          <DrawerLabel nomor={2} id="hasil-label">
            Hasil
          </DrawerLabel>
          <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm" aria-live="polite">
            <span>
              <strong className="font-display text-2xl font-semibold tabular-nums">{hasil.length}</strong> produk
            </span>
            <span className="text-status-pernah">
              <strong className="font-display text-2xl font-semibold tabular-nums">{jumlah("dipakai")}</strong> pernah dipakai
            </span>
            <span className="text-status-baru">
              <strong className="font-display text-2xl font-semibold tabular-nums">{jumlah("belum")}</strong> belum
            </span>
            <span className="text-status-invalid">
              <strong className="font-display text-2xl font-semibold tabular-nums">{jumlah("tidak_valid")}</strong> tidak valid
            </span>
          </p>
          <ul className="flex flex-col gap-5">
            {hasil.map((h, i) => (
              <li key={h.status === "tidak_valid" ? `x-${h.link}` : `${h.shopId}.${h.itemId}`} className="animate-masuk" style={stagger(i)}>
                {h.status === "dipakai" ? (
                  <HasilDipakai hasil={h} />
                ) : h.status === "belum" ? (
                  <IndexCard tone="baru" tab={<Tab status="baru" label="Belum pernah dipakai" />}>
                    <div className="flex flex-col gap-4 md:flex-row md:items-center">
                      <Identitas link={h.link} kode={<KodeProduk shopId={h.shopId} itemId={h.itemId} className="text-muted-foreground" />} />
                      <Button asChild variant="outline" className="md:shrink-0">
                        <Link to="/konten/baru">
                          <Plus aria-hidden="true" />
                          Buat konten
                        </Link>
                      </Button>
                    </div>
                  </IndexCard>
                ) : (
                  <IndexCard tone="invalid" tab={<Tab status="tidak_valid" />}>
                    <div className="flex flex-col gap-2">
                      <Identitas link={h.link} />
                      <details className="text-sm">
                        <summary className="w-fit cursor-pointer rounded text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring">
                          Kenapa?
                        </summary>
                        <p className="mt-2 text-muted-foreground">{h.alasan}</p>
                      </details>
                    </div>
                  </IndexCard>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function Identitas({ link, kode }: { link: string; kode?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <p className="line-clamp-2 text-sm font-medium break-all">{link}</p>
      {kode}
    </div>
  );
}

function HasilDipakai({ hasil: h }: { hasil: Dipakai }) {
  return (
    <IndexCard tone="pernah" tab={<Tab status="sudah_ada" label={`Pernah · ${h.konten.length} video`} />}>
      <div className="flex flex-col gap-3">
        <Identitas link={h.link} kode={<KodeProduk shopId={h.shopId} itemId={h.itemId} className="text-muted-foreground" />} />
        <ul className="flex flex-col divide-y rounded-xl border" aria-label="Video yang menempel produk ini">
          {h.konten.map((k) => (
            <li key={k.id}>
              <Link
                to={`/konten/${k.id}`}
                className="flex flex-col gap-1 p-3 outline-none hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset sm:flex-row sm:items-center sm:gap-3"
              >
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{k.judul}</span>
                <span className="flex items-center gap-3">
                  <StatusBadge status={k.status} />
                  <span className="font-mono text-xs text-muted-foreground">
                    {k.terakhirDiposting ? `Diposting ${formatTanggalRelatif(k.terakhirDiposting)}` : "Belum diposting"}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </IndexCard>
  );
}
