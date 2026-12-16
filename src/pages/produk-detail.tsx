import { ExternalLink, FolderOpen, HardDrive, Loader2, Pencil, Trash2, Upload } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import type { Konten, ProdukItem } from "@shared/api-types";
import { tipeDariMime } from "@shared/konten";
import { formatTanggal } from "@shared/lib/date";
import { formatRupiah } from "@shared/lib/money";
import { DrawerLabel, drawerMetaClass } from "@/components/drawer-label";
import { IndexCard, KodeProduk } from "@/components/index-card";
import { KontenDialog } from "@/components/konten-dialog";
import { KontenTile } from "@/components/konten-tile";
import { DaftarUpload, TombolUpload, useUploadKonten } from "@/components/konten-upload";
import { PageHeader } from "@/components/page-header";
import { ProdukFields } from "@/components/produk-fields";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api";
import { pilihDariDrive } from "@/lib/google-picker";
import { useKontenProduk, useTambahKonten } from "@/lib/konten";
import {
  formDariProduk,
  useHapusProduk,
  useKategori,
  ringkasanTeks,
  useProduk,
  useUbahProduk,
  validasiProduk,
  type ProdukForm,
  type ProdukFormErrors,
} from "@/lib/produk";

export function ProdukDetailPage() {
  const id = Number(useParams().id);
  const q = useProduk(id);
  const [ubahOpen, setUbahOpen] = useState(false);

  return (
    <>
      <PageHeader
        title={q.data?.nama ?? "Produk"}
        back="/produk"
        action={
          q.data && (
            <Button variant="ghost" size="icon" aria-label="Ubah produk" onClick={() => setUbahOpen(true)}>
              <Pencil className="size-5" aria-hidden="true" />
            </Button>
          )
        }
      />
      {q.isPending ? (
        <div className="surface-card flex flex-col gap-3 p-5">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : q.isError ? (
        <ErrorState
          error={q.error}
          action={
            <Button asChild variant="outline">
              <Link to="/produk">Kembali ke produk</Link>
            </Button>
          }
        />
      ) : (
        <>
          <InfoProduk produk={q.data} />
          <KontenSection produk={q.data} />
          <HapusProduk produk={q.data} />
          <UbahProdukDialog key={q.data.updatedAt} produk={q.data} open={ubahOpen} onOpenChange={setUbahOpen} />
        </>
      )}
    </>
  );
}

function KontenSection({ produk }: { produk: ProdukItem }) {
  const produkId = produk.id;
  const q = useKontenProduk(produkId);
  const tambah = useTambahKonten(produkId);
  const upload = useUploadKonten(produkId);
  const [membuka, setMembuka] = useState(false);
  const [dibuka, setDibuka] = useState<Konten | null>(null);

  async function tambahDariDrive() {
    setMembuka(true);
    try {
      const files = await pilihDariDrive();
      if (!files) return;
      const media = files.filter((f) => tipeDariMime(f.mimeType));
      if (media.length < files.length) toast.error("File selain video dan foto dilewati");
      if (media.length === 0) return;
      const { ditambah } = await tambah.mutateAsync(media);
      toast.success(ditambah ? `${ditambah} konten ditambahkan` : "Semua file itu sudah ada di produk ini");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setMembuka(false);
    }
  }

  return (
    <section aria-labelledby="konten-label" className="flex flex-col gap-5">
      <DrawerLabel
        nomor={2}
        id="konten-label"
        action={q.data && q.data.length > 0 && <span className={drawerMetaClass}>{q.data.length} konten</span>}
      >
        Konten
      </DrawerLabel>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-muted-foreground">File tersimpan di Google Drive kamu, folder Laci/{produk.nama}.</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:flex">
          <TombolUpload onFiles={upload.mulai}>
            <Upload aria-hidden="true" />
            Upload video/foto
          </TombolUpload>
          <Button variant="outline" onClick={tambahDariDrive} disabled={membuka}>
            {membuka ? <Loader2 className="animate-spin" aria-hidden="true" /> : <HardDrive aria-hidden="true" />}
            Tambah dari Drive
          </Button>
        </div>
      </div>
      <DaftarUpload uploads={upload.uploads} onUlangi={upload.ulangi} onBuang={upload.buang} />
      {q.isPending ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4 lg:grid-cols-5">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="aspect-9/16 w-full rounded-xl" />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.length === 0 ? (
        upload.uploads.length === 0 && (
          <EmptyState
            icon={FolderOpen}
            title="Belum ada konten"
            description="Upload video atau foto dari perangkat, atau ambil yang sudah ada di Google Drive."
          />
        )
      ) : (
        <ul className="columns-2 gap-3 md:columns-4 lg:columns-5">
          {q.data.map((k) => (
            <li key={k.id} className="mb-5 break-inside-avoid">
              <KontenTile konten={k} onOpen={() => setDibuka(k)} />
            </li>
          ))}
        </ul>
      )}
      {dibuka && <KontenDialog key={dibuka.id} konten={dibuka} produk={produk} onClose={() => setDibuka(null)} />}
    </section>
  );
}

function InfoProduk({ produk: p }: { produk: ProdukItem }) {
  return (
    <section aria-labelledby="info-label" className="flex flex-col gap-5">
      <DrawerLabel nomor={1} id="info-label">
        Kartu produk
      </DrawerLabel>
      <IndexCard tab={<KodeProduk shopId={p.shopId} itemId={p.itemId} />}>
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-8">
      <div className="flex flex-col gap-2">
        <span className="font-display text-3xl font-semibold tracking-tight tabular-nums md:text-4xl">
          {p.harga !== null ? formatRupiah(p.harga) : "Harga belum diisi"}
        </span>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {p.kategori && <span className="rounded-full bg-muted px-2.5 py-0.5">{p.kategori}</span>}
          <span>{ringkasanTeks(p.ringkasan)}</span>
        </div>
      </div>
      <dl className="grid min-w-0 gap-3 text-sm sm:grid-cols-2">
        <Info label="Link Shopee">
          <LinkKeluar href={p.linkAsli} />
        </Info>
        {p.linkAffiliate && (
          <Info label="Link affiliate">
            <LinkKeluar href={p.linkAffiliate} />
          </Info>
        )}
        {p.catatan && <Info label="Catatan">{p.catatan}</Info>}
        <Info label="Disimpan">{formatTanggal(p.createdAt)}</Info>
      </dl>
      </div>
      </IndexCard>
    </section>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words whitespace-pre-line">{children}</dd>
    </div>
  );
}

function LinkKeluar({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex max-w-full items-center gap-1 rounded text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
    >
      <span className="truncate">{href}</span>
      <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
    </a>
  );
}

function UbahProdukDialog({
  produk,
  open,
  onOpenChange,
}: {
  produk: ProdukItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const ubah = useUbahProduk(produk.id);
  const kategoriList = useKategori();
  const [form, setForm] = useState<ProdukForm>(() => formDariProduk(produk));
  const [errors, setErrors] = useState<ProdukFormErrors>({});

  function submit(e: FormEvent) {
    e.preventDefault();
    const { input, errors: errs } = validasiProduk(form);
    setErrors(errs ?? {});
    if (errs) return;
    ubah.mutate(input, {
      onSuccess: () => {
        toast.success("Produk disimpan");
        onOpenChange(false);
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Ubah produk"
      footer={
        <>
          <Button type="submit" form="ubah-produk" disabled={ubah.isPending}>
            {ubah.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {ubah.isPending ? "Menyimpan…" : "Simpan perubahan"}
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
        </>
      }
    >
      <form id="ubah-produk" onSubmit={submit} className="max-h-[60dvh] overflow-y-auto py-1">
        <ProdukFields
          idPrefix="ubah"
          value={form}
          onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
          errors={errors}
          kategoriList={kategoriList}
          withCatatan
        />
      </form>
    </ResponsiveDialog>
  );
}

function HapusProduk({ produk }: { produk: ProdukItem }) {
  const [open, setOpen] = useState(false);
  const hapus = useHapusProduk(produk.id);
  const navigate = useNavigate();

  function konfirmasi() {
    hapus.mutate(undefined, {
      onSuccess: () => {
        toast.success("Produk dihapus");
        navigate("/produk", { replace: true });
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  }

  return (
    <section aria-labelledby="hapus-label" className="flex flex-col gap-4">
      <DrawerLabel nomor={3} id="hapus-label">
        Keluarkan dari laci
      </DrawerLabel>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-muted-foreground">Data produk dan kontennya di Laci dihapus. File di Google Drive tetap aman.</p>
        <Button variant="destructive" onClick={() => setOpen(true)} className="w-full md:w-auto">
          <Trash2 aria-hidden="true" />
          Hapus produk
        </Button>
      </div>
      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title="Hapus produk ini?"
        description={`"${produk.nama}" dan semua data kontennya di Laci akan dihapus. File di Google Drive tidak ikut terhapus.`}
        footer={
          <>
            <Button variant="destructive" disabled={hapus.isPending} onClick={konfirmasi}>
              {hapus.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {hapus.isPending ? "Menghapus…" : "Hapus produk"}
            </Button>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
          </>
        }
      />
    </section>
  );
}
