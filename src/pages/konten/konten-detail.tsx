import { ArrowRight, Check, Copy, ExternalLink, FolderOpen, HardDrive, Loader2, Pencil, Plus, Send, Trash2, Upload, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import type { HasilTempelLink, KontenDetail, KontenFile, Posting } from "@shared/api-types";
import { PLATFORM_LABEL, PLATFORMS, type Platform } from "@shared/konten";
import { formatTanggal, toWIBDate } from "@shared/lib/date";
import { formatNumber, formatRupiah, parseRupiahInput } from "@shared/lib/money";
import { MAX_CEK_LINKS } from "@shared/shopee";
import { isiTemplate } from "@shared/template";
import { drawerMetaClass } from "@/components/drawer-label";
import { FileDialog } from "@/components/file-dialog";
import { FileTile } from "@/components/file-tile";
import { Field } from "@/components/form-field";
import { KodeProduk } from "@/components/index-card";
import { HapusKontenDialog, UbahKontenDialog } from "@/components/konten-aksi";
import { TagChip } from "@/components/konten-daftar";
import { DaftarUpload, TombolUpload, useTambahDariDrive, useUploadKonten } from "@/components/konten-upload";
import { PageHeader } from "@/components/page-header";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { EmptyState, ErrorState } from "@/components/states";
import { STATUS } from "@/components/status-badge";
import { cn } from "@/lib/utils";
import { TanggalPicker } from "@/components/tanggal-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/api";
import {
  bodyDari,
  useAkunList,
  useCatatPosting,
  useHapusLink,
  useHapusPosting,
  useKonten,
  useUbahKomisi,
  useTempelLink,
  useTemplateList,
  useUbahKonten,
} from "@/lib/konten";

/** Isi lengkap PUT dari data konten, diganti sebagian. */
/** File yang dipilih di halaman Buat konten, diteruskan lewat state navigasi. */
export type StateFileBaru = { files: File[] };

export function KontenDetailPage() {
  const id = Number(useParams().id);
  const q = useKonten(id);
  const [ubahOpen, setUbahOpen] = useState(false);
  // Dialog catat posting dibuka dari langkah "Diposting" di kartu 1 atau "Tambah posting" di kartu 5.
  const [postingOpen, setPostingOpen] = useState(false);
  const k = q.data;

  return (
    <>
      <PageHeader
        title={k?.judul ?? "Konten"}
        back="/konten"
        action={
          k && (
            <Button variant="ghost" size="icon" aria-label="Ubah judul dan tag" onClick={() => setUbahOpen(true)}>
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
              <Link to="/konten">Kembali ke daftar konten</Link>
            </Button>
          }
        />
      ) : (
        k && (
          <>
            <KartuKonten konten={k} onTandai={() => setPostingOpen(true)} />
            <FileSection konten={k} utama={k.file.length === 0} />
            <CaptionSection key={k.id} konten={k} />
            <LinkSection konten={k} />
            <PostingSection konten={k} onTambah={() => setPostingOpen(true)} />
            <HapusKonten konten={k} />
            {postingOpen && <PostingDialog konten={k} onClose={() => setPostingOpen(false)} />}
            <UbahKontenDialog konten={k} open={ubahOpen} onOpenChange={setUbahOpen} />
          </>
        )
      )}
    </>
  );
}

/**
 * Kepala tiap seksi detail: nomor dalam lingkaran, judul jelas, dan satu kalimat fungsi seksi.
 * Lebih tegas dari DrawerLabel karena halaman ini panjang dan dibaca orang yang belum hafal isinya.
 */
function JudulSeksi({
  nomor,
  id,
  deskripsi,
  action,
  children,
}: {
  nomor: number;
  id: string;
  deskripsi: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-tint font-mono text-xs font-semibold text-tint-foreground tabular-nums"
      >
        {nomor}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-1">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id={id} className="font-display text-lg leading-tight font-semibold tracking-tight">
            {children}
          </h2>
          {action}
        </div>
        <p className="text-sm text-muted-foreground">{deskripsi}</p>
      </div>
    </div>
  );
}

/* ---------- 01 Kartu konten ---------- */

const ALUR = ["draft", "siap", "diposting"] as const;

/**
 * Status sebagai garis kemajuan (hanya tampilan) + satu tombol untuk langkah berikutnya: pengguna langsung tahu
 * posisi konten dan apa yang bisa diklik. "Diposting" tidak diset langsung, tombolnya membuka dialog catat posting.
 */
function AlurStatus({ konten: k, onTandai }: { konten: KontenDetail; onTandai: () => void }) {
  const ubah = useUbahKonten(k.id);
  const posisi = ALUR.indexOf(k.status);
  const set = (status: "draft" | "siap") => ubah.mutate(bodyDari(k, { status }), { onError: (err) => toast.error(errorMessage(err)) });
  // Satu primary per layar: selama belum ada file, primary-nya Upload di kartu 2.
  const varian = k.file.length > 0 ? "default" : "outline";

  return (
    <div className="flex flex-col gap-4">
      <ol className="grid grid-cols-3" aria-label="Alur status konten">
        {ALUR.map((st, i) => {
          const lewat = i < posisi || (i === posisi && st === "diposting");
          const sekarang = i === posisi;
          const { icon: Icon, label } = STATUS[st];
          return (
            <li key={st} aria-current={sekarang ? "step" : undefined} className="relative flex flex-col items-center gap-1.5 text-center">
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-4 right-[calc(50%+1.375rem)] left-[calc(-50%+1.375rem)] h-0.5 -translate-y-1/2 rounded-full",
                    i <= posisi ? "bg-primary" : "bg-border",
                  )}
                />
              )}
              <span
                className={cn(
                  "relative flex size-8 items-center justify-center rounded-full border-2",
                  lewat
                    ? "border-primary bg-primary text-primary-foreground"
                    : sekarang
                      ? "border-primary bg-tint text-tint-foreground"
                      : "border-border bg-card text-muted-foreground",
                )}
              >
                {lewat ? <Check className="size-4" aria-hidden="true" /> : <Icon className="size-4" aria-hidden="true" />}
              </span>
              <span className={cn("text-xs", sekarang ? "font-medium text-foreground" : "text-muted-foreground")}>
                {st === "diposting" && k.posting.length ? `${label} · ${k.posting.length}` : label}
              </span>
            </li>
          );
        })}
      </ol>
      {k.status === "diposting" ? (
        <p className="text-xs text-muted-foreground">Status mengikuti catatan posting di kartu 5. Hapus semua catatannya untuk mengubah status.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {k.status === "draft" ? (
            <Button variant={varian} disabled={ubah.isPending} onClick={() => set("siap")}>
              {ubah.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
              Tandai siap posting
            </Button>
          ) : (
            <>
              <Button variant={varian} onClick={onTandai}>
                <Send aria-hidden="true" />
                Tandai diposting
              </Button>
              <Button variant="link" className="h-auto px-0 text-muted-foreground" disabled={ubah.isPending} onClick={() => set("draft")}>
                Kembali ke draft
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function KartuKonten({ konten: k, onTandai }: { konten: KontenDetail; onTandai: () => void }) {
  return (
    <section aria-labelledby="kartu-label" className="surface-card flex flex-col gap-5 p-4 md:p-6">
      <JudulSeksi
        nomor={1}
        id="kartu-label"
        deskripsi="Status, tag, dan ringkasan isi konten ini."
        action={<span className={drawerMetaClass}>Dibuat {formatTanggal(k.createdAt)}</span>}
      >
        Kartu konten
      </JudulSeksi>
      <div>
        <div className="grid gap-5 md:grid-cols-2 md:gap-8">
          <div className="flex flex-col gap-3">
            <p className="text-xs text-muted-foreground">Status</p>
            <AlurStatus konten={k} onTandai={onTandai} />
            <div className="flex flex-wrap gap-1.5">
              {k.tag.length ? (
                k.tag.map((t) => <TagChip key={t} nama={t} link />)
              ) : (
                <span className="text-xs text-muted-foreground">Belum ada tag</span>
              )}
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-3 text-sm">
            <Angka label="File" nilai={k.file.length} />
            <Angka label="Link produk" nilai={k.link.length} />
            <Angka label="Posting" nilai={k.posting.length} />
            {k.gdriveFolderId && (
              <div className="col-span-3">
                <a
                  href={`https://drive.google.com/drive/folders/${encodeURIComponent(k.gdriveFolderId)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded text-sm text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
                >
                  Buka folder di Google Drive
                  <ExternalLink className="size-4" aria-hidden="true" />
                </a>
              </div>
            )}
          </dl>
        </div>
      </div>
    </section>
  );
}

function Angka({ label, nilai }: { label: string; nilai: number }) {
  return (
    // dt dulu di DOM (urutan dl yang benar), angka tampil di atas lewat flex-col-reverse.
    <div className="flex flex-col-reverse gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-display text-2xl font-semibold tabular-nums">{nilai}</dd>
    </div>
  );
}

/* ---------- 02 File ---------- */

function FileSection({ konten: k, utama }: { konten: KontenDetail; utama: boolean }) {
  const upload = useUploadKonten(k.id);
  const drive = useTambahDariDrive(k.id);
  const [dibuka, setDibuka] = useState<KontenFile | null>(null);

  // File yang dipilih di halaman Buat konten langsung diupload di sini, sekali saja (ref menahan efek ganda StrictMode).
  const location = useLocation();
  const navigate = useNavigate();
  const sudah = useRef(false);
  useEffect(() => {
    const st = location.state as StateFileBaru | null;
    if (sudah.current || !st?.files?.length) return;
    sudah.current = true;
    upload.mulai(st.files);
    navigate(location.pathname, { replace: true, state: null });
  });

  return (
    <section aria-labelledby="file-label" className="surface-card flex flex-col gap-5 p-4 md:p-6">
      <JudulSeksi
        nomor={2}
        id="file-label"
        deskripsi="Video atau foto yang siap diposting, tersimpan di Google Drive kamu."
        action={k.file.length > 0 && <span className={drawerMetaClass}>{k.file.length} file</span>}
      >
        File
      </JudulSeksi>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p className="text-xs text-muted-foreground">File diupload ke Google Drive kamu, folder Laci.</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:flex">
          <TombolUpload variant={utama ? "default" : "outline"} onFiles={upload.mulai}>
            <Upload aria-hidden="true" />
            Upload video/foto
          </TombolUpload>
          <Button variant="outline" onClick={drive.buka} disabled={drive.membuka}>
            {drive.membuka ? <Loader2 className="animate-spin" aria-hidden="true" /> : <HardDrive aria-hidden="true" />}
            Tambah dari Drive
          </Button>
        </div>
      </div>
      <DaftarUpload uploads={upload.uploads} onUlangi={upload.ulangi} onBuang={upload.buang} />
      {k.file.length === 0 ? (
        upload.uploads.length === 0 && (
          <EmptyState icon={FolderOpen} title="Belum ada file" description="Upload video atau foto, atau ambil yang sudah ada di Google Drive." />
        )
      ) : (
        <ul className="columns-2 gap-3 md:columns-4 lg:columns-5">
          {k.file.map((f) => (
            <li key={f.id} className="mb-5 break-inside-avoid">
              <FileTile file={f} onOpen={() => setDibuka(f)} />
            </li>
          ))}
        </ul>
      )}
      {dibuka && <FileDialog key={dibuka.id} kontenId={k.id} file={dibuka} onClose={() => setDibuka(null)} />}
    </section>
  );
}

/* ---------- 03 Caption ---------- */

/** Pilihan terakhir pengguna di perangkat ini, dipakai sebagai bawaan berikutnya. */
const KUNCI_TEMPLATE = "laci-template-terakhir";
const KUNCI_AKUN = "laci-akun-terakhir";

function CaptionSection({ konten: k }: { konten: KontenDetail }) {
  const templateList = useTemplateList();
  const ubah = useUbahKonten(k.id);
  const [caption, setCaption] = useState(k.caption ?? "");
  const [hashtag, setHashtag] = useState(k.hashtag ?? "");
  // Template terakhir yang dipakai, supaya select menampilkan pilihannya.
  const [templateId, setTemplateId] = useState("");
  const berubah = caption !== (k.caption ?? "") || hashtag !== (k.hashtag ?? "");
  const isiDengan = (isi: string) => isiTemplate(isi, { judul: k.judul, tag: k.tag, link: k.link.map((l) => l.link) });

  // Caption masih kosong → isi dari template terakhir (atau satu-satunya template). Belum disimpan sampai pengguna menyimpan.
  const sudahOtomatis = useRef(false);
  const [otomatis, setOtomatis] = useState(false);
  useEffect(() => {
    if (sudahOtomatis.current || !templateList.data) return;
    sudahOtomatis.current = true;
    if (caption.trim()) return;
    const list = templateList.data;
    const t = list.find((x) => String(x.id) === localStorage.getItem(KUNCI_TEMPLATE)) ?? (list.length === 1 ? list[0] : undefined);
    if (!t) return;
    setTemplateId(String(t.id));
    setCaption(isiDengan(t.isi));
    setOtomatis(true);
  }, [templateList.data]);

  function pakaiTemplate(id: string) {
    const t = templateList.data?.find((x) => String(x.id) === id);
    if (!t) return;
    const sebelumnya = caption;
    setTemplateId(id);
    setOtomatis(false);
    localStorage.setItem(KUNCI_TEMPLATE, id);
    setCaption(isiDengan(t.isi));
    // Caption lama tertimpa → beri jalan pulang.
    toast.success(
      `Template "${t.nama}" dipakai`,
      sebelumnya.trim()
        ? {
            action: {
              label: "Urungkan",
              onClick: () => {
                setCaption(sebelumnya);
                setTemplateId("");
              },
            },
          }
        : undefined,
    );
  }

  function simpan(e: FormEvent) {
    e.preventDefault();
    ubah.mutate(bodyDari(k, { caption, hashtag }), {
      onSuccess: () => toast.success("Caption disimpan"),
      onError: (err) => toast.error(errorMessage(err)),
    });
  }

  async function salin() {
    const teks = [caption.trim(), hashtag.trim()].filter(Boolean).join("\n\n");
    if (!teks) return toast.error("Caption dan hashtag masih kosong");
    try {
      await navigator.clipboard.writeText(teks);
      toast.success("Caption disalin");
    } catch {
      toast.error("Tidak bisa menyalin. Salin manual dari kolom caption.");
    }
  }

  return (
    <section aria-labelledby="caption-label" className="surface-card flex flex-col gap-5 p-4 md:p-6">
      <JudulSeksi nomor={3} id="caption-label" deskripsi="Teks dan hashtag yang kamu tempel saat posting. Bisa diisi dari template.">
        Caption
      </JudulSeksi>
      <form onSubmit={simpan} className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Field
            label="Template caption"
            htmlFor="konten-template"
            hint={
              templateList.data?.length === 0
                ? (
                    <>
                      Belum ada template. Buat di menu{" "}
                      <Link
                        to="/pengaturan"
                        className="rounded text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring"
                      >
                        Pengaturan
                      </Link>
                      .
                    </>
                  )
                : otomatis && berubah
                  ? "Terisi dari template terakhir. Klik Simpan caption supaya tersimpan di konten ini."
                  : "Mengganti isi caption. Link produk ikut terisi kalau sudah ditempel."
            }
          >
            <Select value={templateId} onValueChange={pakaiTemplate} disabled={!templateList.data?.length}>
              <SelectTrigger id="konten-template" className="w-full">
                <SelectValue placeholder="Pilih template" />
              </SelectTrigger>
              <SelectContent>
                {templateList.data?.map((t) => (
                  <SelectItem key={t.id} value={String(t.id)}>
                    {t.nama}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Hashtag" htmlFor="konten-hashtag">
            <Input
              id="konten-hashtag"
              maxLength={500}
              placeholder="#racunshopee #shopeehaul"
              value={hashtag}
              onChange={(e) => setHashtag(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Caption" htmlFor="konten-caption">
          <Textarea id="konten-caption" rows={6} maxLength={2200} value={caption} onChange={(e) => setCaption(e.target.value)} />
        </Field>
        <div className="flex flex-col gap-2 sm:flex-row md:col-span-2 md:justify-end">
          <Button type="button" variant="outline" onClick={salin}>
            <Copy aria-hidden="true" />
            Salin caption + hashtag
          </Button>
          <Button type="submit" variant="outline" disabled={!berubah || ubah.isPending}>
            {ubah.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {ubah.isPending ? "Menyimpan…" : berubah ? "Simpan caption" : "Caption tersimpan"}
          </Button>
        </div>
      </form>
    </section>
  );
}

/* ---------- 04 Link produk ---------- */

/** Ringkasan hasil tempel untuk toast: "2 link ditambahkan · 1 sudah ada". */
function ringkasTempel(h: HasilTempelLink) {
  return [
    h.ditambah.length && `${h.ditambah.length} link ditambahkan`,
    h.dilewati && `${h.dilewati} sudah ada`,
    h.tidakValid.length && `${h.tidakValid.length} tidak valid`,
  ]
    .filter(Boolean)
    .join(" · ");
}

function LinkSection({ konten: k }: { konten: KontenDetail }) {
  const tempel = useTempelLink(k.id);
  const hapus = useHapusLink(k.id);
  const [teks, setTeks] = useState("");
  const [tidakValid, setTidakValid] = useState<HasilTempelLink["tidakValid"]>([]);

  function submit(e: FormEvent) {
    e.preventDefault();
    tempel.mutate(teks, {
      onSuccess: (h) => {
        toast.success(ringkasTempel(h));
        // Yang tidak valid tetap di kotak supaya bisa diperbaiki.
        setTeks(h.tidakValid.map((x) => x.link).join("\n"));
        setTidakValid(h.tidakValid);
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  }

  async function salin(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link disalin");
    } catch {
      toast.error("Tidak bisa menyalin link");
    }
  }

  return (
    <section aria-labelledby="link-label" className="surface-card flex flex-col gap-5 p-4 md:p-6">
      <JudulSeksi
        nomor={4}
        id="link-label"
        deskripsi="Link produk Shopee yang kamu pasang di video ini."
        action={k.link.length > 0 && <span className={drawerMetaClass}>{k.link.length} produk</span>}
      >
        Link produk
      </JudulSeksi>
      {k.link.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Belum ada link. Tempel link produk yang kamu tag di video ini, biasanya setelah posting. Boleh dikosongkan.
        </p>
      )}
      {k.link.length > 0 && (
        <ul className="divide-y rounded-xl border">
          {k.link.map((l) => (
            <li key={l.id} className="flex items-center gap-3 p-3 md:px-4">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                {l.nama && <span className="truncate text-sm font-medium">{l.nama}</span>}
                <a
                  href={l.link}
                  target="_blank"
                  rel="noreferrer"
                  className="truncate rounded text-sm text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
                >
                  {l.link}
                </a>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                  <KodeProduk shopId={l.shopId} itemId={l.itemId} className="text-muted-foreground" />
                  {l.dipakaiLain > 0 && (
                    <Link
                      to={`/cari?teks=${encodeURIComponent(l.linkAsli)}`}
                      className="inline-flex min-h-6 items-center rounded text-xs text-status-pernah underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
                    >
                      Juga dipakai di {l.dipakaiLain} video lain
                    </Link>
                  )}
                </span>
              </div>
              <Button variant="ghost" size="icon" aria-label={`Salin link ${l.nama ?? l.itemId}`} onClick={() => salin(l.link)}>
                <Copy aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Hapus link ${l.nama ?? l.itemId}`}
                disabled={hapus.isPending}
                onClick={() => hapus.mutate(l.id, { onError: (err) => toast.error(errorMessage(err)) })}
              >
                <X aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field
          label="Tempel link produk"
          htmlFor="tempel-link"
          hint={`Satu link per baris, maksimal ${MAX_CEK_LINKS}. Link pendek dan link affiliate juga bisa.`}
        >
          <Textarea
            id="tempel-link"
            rows={3}
            value={teks}
            onChange={(e) => setTeks(e.target.value)}
            placeholder={"https://s.shopee.co.id/…\nhttps://shopee.co.id/…"}
          />
        </Field>
        {tidakValid.length > 0 && (
          <ul role="alert" className="flex flex-col gap-1 rounded-lg bg-status-invalid-soft p-3 text-xs text-status-invalid">
            {tidakValid.map((x) => (
              <li key={x.link} className="break-all">
                {x.link}: {x.alasan}
              </li>
            ))}
          </ul>
        )}
        <Button type="submit" variant="outline" disabled={!teks.trim() || tempel.isPending} className="sm:self-end">
          {tempel.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {tempel.isPending ? "Mengecek link…" : "Tempel link"}
        </Button>
      </form>
    </section>
  );
}

/* ---------- 05 Posting ---------- */

function PostingSection({ konten: k, onTambah }: { konten: KontenDetail; onTambah: () => void }) {
  const hapus = useHapusPosting(k.id);
  const [komisiDibuka, setKomisiDibuka] = useState<Posting | null>(null);
  const terisi = k.posting.filter((p) => p.komisi !== null);
  const total = terisi.reduce((n, p) => n + p.komisi!, 0);
  return (
    <section aria-labelledby="posting-label" className="surface-card flex flex-col gap-5 p-4 md:p-6">
      <JudulSeksi
        nomor={5}
        id="posting-label"
        deskripsi="Riwayat di akun mana dan kapan video ini diposting, beserta komisi dari tiap posting."
        action={
          k.posting.length > 0 && (
            <span className={drawerMetaClass}>
              {k.posting.length} kali{terisi.length > 0 && ` · ${formatRupiah(total)}`}
            </span>
          )
        }
      >
        Posting
      </JudulSeksi>
      {k.posting.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Belum pernah diposting. Pilih Diposting di status kartu 1, atau tambah catatan di sini. Boleh ke beberapa akun.
        </p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {k.posting.map((p) => (
            <li key={p.id} className="flex items-center gap-3 p-3 md:px-4">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-sm font-medium">{p.akunNama ?? "Tanpa akun"}</span>
                <span className="text-xs text-muted-foreground">
                  {[p.platform && PLATFORM_LABEL[p.platform], formatTanggal(p.tanggalPosting)].filter(Boolean).join(" · ")}
                </span>
              </div>
              {/* Komisi diisi belakangan, setelah angkanya muncul di dashboard affiliate. */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setKomisiDibuka(p)}
                aria-label={
                  p.komisi === null
                    ? `Isi komisi posting ${formatTanggal(p.tanggalPosting)}`
                    : `Ubah komisi posting ${formatTanggal(p.tanggalPosting)}`
                }
                className={cn("h-9 shrink-0 tabular-nums", p.komisi === null ? "text-primary" : "font-semibold")}
              >
                {p.komisi === null ? (
                  <>
                    <Plus aria-hidden="true" />
                    Isi komisi
                  </>
                ) : (
                  formatRupiah(p.komisi)
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Hapus catatan posting ${formatTanggal(p.tanggalPosting)}`}
                disabled={hapus.isPending}
                onClick={() => hapus.mutate(p.id, { onError: (err) => toast.error(errorMessage(err)) })}
              >
                <X aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Button variant="outline" onClick={onTambah} className="sm:self-start">
        <Plus aria-hidden="true" />
        Tambah posting
      </Button>
      {komisiDibuka && <KomisiDialog kontenId={k.id} posting={komisiDibuka} onClose={() => setKomisiDibuka(null)} />}
    </section>
  );
}

/** Isi komisi satu posting dalam Rupiah. Kosongkan = belum diisi lagi. */
function KomisiDialog({ kontenId, posting: p, onClose }: { kontenId: number; posting: Posting; onClose: () => void }) {
  const ubah = useUbahKomisi(kontenId);
  const [teks, setTeks] = useState(p.komisi === null ? "" : formatNumber(p.komisi));
  const [error, setError] = useState<string>();

  function simpan(komisi: number | null) {
    ubah.mutate(
      { postingId: p.id, komisi },
      {
        onSuccess: () => {
          toast.success(komisi === null ? "Komisi dikosongkan" : `Komisi ${formatRupiah(komisi)} disimpan`);
          onClose();
        },
        onError: (err) => setError(errorMessage(err)),
      },
    );
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const n = parseRupiahInput(teks);
    if (n === null) return setError(teks.trim() ? "Komisi terlalu besar" : "Isi komisinya dulu, misalnya 25.000");
    simpan(n);
  }

  const asal = [p.akunNama ?? "Tanpa akun", p.platform && PLATFORM_LABEL[p.platform], formatTanggal(p.tanggalPosting)].filter(Boolean).join(" · ");
  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Komisi posting"
      description={asal}
      footer={
        <>
          <Button type="submit" form="isi-komisi" disabled={ubah.isPending}>
            {ubah.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {ubah.isPending ? "Menyimpan…" : "Simpan komisi"}
          </Button>
          {p.komisi !== null && (
            <Button variant="ghost" className="text-destructive" disabled={ubah.isPending} onClick={() => simpan(null)}>
              Kosongkan
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
        </>
      }
    >
      <form id="isi-komisi" onSubmit={submit} noValidate className="py-1">
        <Field label="Komisi (Rp)" htmlFor="komisi" error={error} hint="Lihat angkanya di dashboard affiliate untuk video ini.">
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">Rp</span>
            <Input
              id="komisi"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              value={teks}
              onChange={(e) => {
                const n = parseRupiahInput(e.target.value);
                setTeks(n === null ? "" : formatNumber(n));
                setError(undefined);
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "komisi-error" : undefined}
              className="pl-10 tabular-nums"
            />
          </div>
        </Field>
      </form>
    </ResponsiveDialog>
  );
}

/** Radix Select tidak menerima value kosong. */
const TANPA_AKUN = "none";

function PostingDialog({ konten: k, onClose }: { konten: KontenDetail; onClose: () => void }) {
  const akunList = useAkunList();
  const catat = useCatatPosting(k.id);
  const [akun, setAkun] = useState<string>();
  const [platform, setPlatform] = useState<Platform>("shopee_video");
  const [tanggal, setTanggal] = useState(toWIBDate());
  const [teksLink, setTeksLink] = useState("");
  // Bawaan: akun yang terakhir dipakai mencatat posting di perangkat ini, kalau masih ada; kalau tidak, akun pertama.
  const terakhir = akunList.data?.find((a) => String(a.id) === localStorage.getItem(KUNCI_AKUN)) ?? akunList.data?.[0];
  const akunDipilih = akun ?? (terakhir ? String(terakhir.id) : TANPA_AKUN);

  function submit(e: FormEvent) {
    e.preventDefault();
    const akunId = akunDipilih === TANPA_AKUN ? null : Number(akunDipilih);
    catat.mutate(
      { akunId, platform: akunId ? null : platform, tanggalPosting: tanggal, teksLink },
      {
        onSuccess: ({ digabung, link }) => {
          if (akunId) localStorage.setItem(KUNCI_AKUN, String(akunId));
          toast.success(digabung ? "Posting ini sudah tercatat sebelumnya" : "Dicatat sebagai diposting");
          if (link?.tidakValid.length)
            toast.error(`${link.tidakValid.length} link tidak valid dan tidak disimpan. Tempel ulang di bagian Link produk.`);
          onClose();
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  }

  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Catat posting"
      description="Catat di mana dan kapan konten ini diposting."
      footer={
        <>
          <Button type="submit" form="catat-posting" disabled={catat.isPending}>
            {catat.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {catat.isPending ? "Mencatat…" : "Simpan catatan posting"}
          </Button>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
        </>
      }
    >
      <form id="catat-posting" onSubmit={submit} className="flex max-h-[60dvh] flex-col gap-4 overflow-y-auto py-1">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Akun" htmlFor="posting-akun" hint={akunList.data?.length === 0 ? "Belum ada akun. Tambah di menu Pengaturan." : undefined}>
            <Select value={akunDipilih} onValueChange={setAkun}>
              <SelectTrigger id="posting-akun" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {akunList.data?.map((a) => (
                  <SelectItem key={a.id} value={String(a.id)}>
                    {a.namaAkun} · {PLATFORM_LABEL[a.platform]}
                  </SelectItem>
                ))}
                <SelectItem value={TANPA_AKUN}>Tanpa akun</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          {akunDipilih === TANPA_AKUN && (
            <Field label="Platform" htmlFor="posting-platform">
              <Select value={platform} onValueChange={(v) => setPlatform(v as Platform)}>
                <SelectTrigger id="posting-platform" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PLATFORMS.map((p) => (
                    <SelectItem key={p} value={p}>
                      {PLATFORM_LABEL[p]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        </div>
        <Field label="Tanggal posting" htmlFor="posting-tanggal">
          <TanggalPicker id="posting-tanggal" value={tanggal} onChange={(v) => setTanggal(v || toWIBDate())} />
        </Field>
        <Field label="Link produk yang ditempel (opsional)" htmlFor="posting-link" hint="Satu link per baris. Tersimpan di bagian Link produk.">
          <Textarea
            id="posting-link"
            rows={3}
            value={teksLink}
            onChange={(e) => setTeksLink(e.target.value)}
            placeholder={"https://s.shopee.co.id/…"}
          />
        </Field>
      </form>
    </ResponsiveDialog>
  );
}

/* ---------- 06 Hapus ---------- */

function HapusKonten({ konten: k }: { konten: KontenDetail }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <section aria-labelledby="hapus-label" className="surface-card flex flex-col gap-5 p-4 md:p-6">
      <JudulSeksi nomor={6} id="hapus-label" deskripsi="Catatan konten ini di Laci dihapus. File di Google Drive tetap aman.">
        Keluarkan dari laci
      </JudulSeksi>
      <div className="flex">
        <Button variant="destructive" onClick={() => setOpen(true)} className="w-full md:w-auto">
          <Trash2 aria-hidden="true" />
          Hapus konten
        </Button>
      </div>
      <HapusKontenDialog konten={k} open={open} onOpenChange={setOpen} onDihapus={() => navigate("/konten", { replace: true })} />
    </section>
  );
}

/* ---------- Ubah judul & tag ---------- */
