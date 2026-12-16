import { Loader2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import type { HasilCek } from "@shared/api-types";
import { formatTanggalRelatif } from "@shared/lib/date";
import { MAX_CEK_LINKS, type ProdukCreateInput } from "@shared/schemas";
import { linkAffiliateDari } from "@shared/shopee";
import { Field } from "@/components/form-field";
import { PageHeader } from "@/components/page-header";
import { ProdukFields } from "@/components/produk-fields";
import { ErrorState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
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
const keyOf = (h: { shopId: string; itemId: string }) => `${h.shopId}.${h.itemId}`;
/** Isian awal: kalau yang ditempel link affiliate, kolom link affiliate langsung terisi. */
const formAwal = (h: Baru): ProdukForm => ({ ...FORM_KOSONG, linkAffiliate: linkAffiliateDari(h.link) ?? "" });

export function CekLinkPage() {
  const [teks, setTeks] = useState("");
  const cek = useCekLink();
  const simpan = useSimpanProduk();
  const kategoriList = useKategori();
  // Isian per produk baru, disimpan per key supaya tidak hilang saat cek ulang.
  const [forms, setForms] = useState<Record<string, ProdukForm>>({});
  const [errors, setErrors] = useState<Record<string, ProdukFormErrors>>({});
  /** Key baris yang sedang disimpan, atau "semua". */
  const [menyimpan, setMenyimpan] = useState<string | null>(null);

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

      <form onSubmit={jalankanCek} className="flex flex-col gap-3">
        <Field label="Tempel link Shopee" htmlFor="teks" hint={`Satu link per baris, maksimal ${MAX_CEK_LINKS}. Link pendek (shp.ee) juga bisa.`}>
          <Textarea
            id="teks"
            rows={5}
            value={teks}
            onChange={(e) => setTeks(e.target.value)}
            placeholder="https://shopee.co.id/…"
            className="min-h-32"
          />
        </Field>
        <Button
          type="submit"
          variant={baru.length >= 2 ? "outline" : "default"}
          disabled={sibuk || !teks.trim()}
          className="w-full md:w-auto md:self-start"
        >
          {cek.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {cek.isPending ? "Mengecek…" : "Cek link"}
        </Button>
      </form>

      {cek.isError && <ErrorState error={cek.error} onRetry={() => jalankanCek()} />}

      {hasil && (
        <section aria-label="Hasil cek" className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {hasil.length} link · {jumlah("baru")} baru · {jumlah("sudah_ada")} pernah · {jumlah("tidak_valid")} tidak valid
          </p>
          <ul className="flex flex-col gap-3">
            {hasil.map((h) => {
              if (h.status === "tidak_valid") return <BarisTidakValid key={`x-${h.link}`} hasil={h} />;
              if (h.status === "sudah_ada") return <BarisPernah key={keyOf(h)} hasil={h} />;
              const key = keyOf(h);
              return (
                <li key={key} className="flex flex-col gap-4 rounded-xl border p-4">
                  <BarisKepala badge={<StatusBadge status="baru" />} link={h.link} />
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

function BarisKepala({ badge, link }: { badge: ReactNode; link: string }) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-1.5">
      {badge}
      <p className="w-full truncate text-xs text-muted-foreground">{link}</p>
    </div>
  );
}

function BarisPernah({ hasil: h }: { hasil: Extract<HasilCek, { status: "sudah_ada" }> }) {
  const p = h.produk;
  const tanggal = formatTanggalRelatif(p.ringkasan.terakhirDiposting ?? p.createdAt);
  return (
    <li className="flex flex-col gap-3 rounded-xl border p-4 md:flex-row md:items-center">
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        <StatusBadge status="sudah_ada" label={`Pernah · ${tanggal}`} />
        <p className="line-clamp-2 text-sm font-medium">{p.nama}</p>
        <p className="text-xs text-muted-foreground">{ringkasanTeks(p.ringkasan)}</p>
      </div>
      <Button asChild variant="outline">
        <Link to={`/produk/${p.id}`}>Lihat riwayat</Link>
      </Button>
    </li>
  );
}

function BarisTidakValid({ hasil: h }: { hasil: Extract<HasilCek, { status: "tidak_valid" }> }) {
  return (
    <li className="flex flex-col gap-2 rounded-xl border p-4">
      <BarisKepala badge={<StatusBadge status="tidak_valid" />} link={h.link} />
      <details className="text-sm">
        <summary className="w-fit cursor-pointer rounded text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring">
          Kenapa?
        </summary>
        <p className="mt-2 text-muted-foreground">{h.alasan}</p>
      </details>
    </li>
  );
}
