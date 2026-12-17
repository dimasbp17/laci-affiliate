import { Copy, ExternalLink, FolderOpen, HardDrive, Loader2, Pencil, Send, Trash2, Upload, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import type { HasilTempelLink, KontenDetail, KontenFile } from "@shared/api-types";
import { PLATFORM_LABEL, PLATFORMS, tolakUbahStatus, type FilePeran, type Platform } from "@shared/konten";
import { formatTanggal, toWIBDate } from "@shared/lib/date";
import type { KontenUpdateInput } from "@shared/schemas";
import { MAX_CEK_LINKS } from "@shared/shopee";
import { pecahTag } from "@shared/tag";
import { isiTemplate } from "@shared/template";
import { DrawerLabel, drawerMetaClass } from "@/components/drawer-label";
import { FileDialog } from "@/components/file-dialog";
import { FileTile } from "@/components/file-tile";
import { Field } from "@/components/form-field";
import { IndexCard, KodeProduk } from "@/components/index-card";
import { TagChip } from "@/components/konten-daftar";
import { DaftarUpload, TombolUpload, useTambahDariDrive, useUploadKonten } from "@/components/konten-upload";
import { PageHeader } from "@/components/page-header";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { EmptyState, ErrorState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { TagInput } from "@/components/tag-input";
import { TanggalPicker } from "@/components/tanggal-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { errorMessage } from "@/lib/api";
import {
  useAkunList,
  useCatatPosting,
  useHapusKonten,
  useHapusLink,
  useHapusPosting,
  useKonten,
  useTempelLink,
  useTemplateList,
  useUbahKonten,
} from "@/lib/konten";

/** Isi lengkap PUT dari data konten, diganti sebagian. */
const bodyDari = (k: KontenDetail, patch: Partial<KontenUpdateInput>): KontenUpdateInput => ({
  judul: k.judul,
  status: k.status,
  caption: k.caption,
  hashtag: k.hashtag,
  tag: k.tag,
  ...patch,
});

/** File yang dipilih di halaman Buat konten, diteruskan lewat state navigasi. */
export type StateFileBaru = { files: File[]; peran: FilePeran };

export function KontenDetailPage() {
  const id = Number(useParams().id);
  const q = useKonten(id);
  const [ubahOpen, setUbahOpen] = useState(false);
  const k = q.data;
  // Satu tombol primary per layar: upload selama belum ada file jadi, sesudahnya Tandai diposting.
  const utama = k?.file.some((f) => f.peran === "jadi") ? "posting" : "upload";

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
            <KartuKonten konten={k} />
            <FileSection konten={k} utama={utama === "upload"} />
            <CaptionSection key={k.id} konten={k} />
            <LinkSection konten={k} />
            <PostingSection konten={k} utama={utama === "posting"} />
            <HapusKonten konten={k} />
            <UbahKontenDialog key={k.updatedAt} konten={k} open={ubahOpen} onOpenChange={setUbahOpen} />
          </>
        )
      )}
    </>
  );
}

/* ---------- 01 Kartu konten ---------- */

function KartuKonten({ konten: k }: { konten: KontenDetail }) {
  const ubah = useUbahKonten(k.id);
  const jadi = k.file.filter((f) => f.peran === "jadi").length;
  const terkunci = tolakUbahStatus("siap", k.posting.length > 0) !== null;

  return (
    <section aria-labelledby="kartu-label" className="flex flex-col gap-5">
      <DrawerLabel nomor={1} id="kartu-label">
        Kartu konten
      </DrawerLabel>
      <IndexCard tab={`Dibuat ${formatTanggal(k.createdAt)}`}>
        <div className="grid gap-5 md:grid-cols-2 md:gap-8">
          <div className="flex flex-col gap-3">
            <p className="text-xs text-muted-foreground">Status</p>
            {terkunci ? (
              <div className="flex flex-col gap-1.5">
                <StatusBadge status="diposting" />
                <p className="text-xs text-muted-foreground">Mengikuti catatan posting di bawah. Hapus semua catatannya untuk mengubah status.</p>
              </div>
            ) : (
              <ToggleGroup
                type="single"
                variant="outline"
                value={k.status}
                disabled={ubah.isPending}
                aria-label="Status konten"
                onValueChange={(v) =>
                  v &&
                  v !== k.status &&
                  ubah.mutate(bodyDari(k, { status: v as "draft" | "siap" }), { onError: (err) => toast.error(errorMessage(err)) })
                }
                className="w-full sm:w-fit"
              >
                <ToggleGroupItem value="draft" className="flex-1 px-4">
                  <StatusBadge status="draft" className="bg-transparent px-0" />
                </ToggleGroupItem>
                <ToggleGroupItem value="siap" className="flex-1 px-4">
                  <StatusBadge status="siap" className="bg-transparent px-0" />
                </ToggleGroupItem>
              </ToggleGroup>
            )}
            <div className="flex flex-wrap gap-1.5">
              {k.tag.length ? (
                k.tag.map((t) => <TagChip key={t} nama={t} link />)
              ) : (
                <span className="text-xs text-muted-foreground">Belum ada tag</span>
              )}
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-3 text-sm">
            <Angka label="File jadi" nilai={jadi} />
            <Angka label="Bahan mentah" nilai={k.file.length - jadi} />
            <Angka label="Link produk" nilai={k.link.length} />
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
      </IndexCard>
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
  const [peran, setPeran] = useState<FilePeran>("jadi");
  const [dibuka, setDibuka] = useState<KontenFile | null>(null);

  // File yang dipilih di halaman Buat konten langsung diupload di sini, sekali saja (ref menahan efek ganda StrictMode).
  const location = useLocation();
  const navigate = useNavigate();
  const sudah = useRef(false);
  useEffect(() => {
    const st = location.state as StateFileBaru | null;
    if (sudah.current || !st?.files?.length) return;
    sudah.current = true;
    upload.mulai(st.files, st.peran);
    navigate(location.pathname, { replace: true, state: null });
  });

  const grup = (["jadi", "mentah"] as const).map((p) => ({ peran: p, list: k.file.filter((f) => f.peran === p) }));

  return (
    <section aria-labelledby="file-label" className="flex flex-col gap-5">
      <DrawerLabel nomor={2} id="file-label" action={k.file.length > 0 && <span className={drawerMetaClass}>{k.file.length} file</span>}>
        File
      </DrawerLabel>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <span id="peran-label" className="text-sm text-muted-foreground">
            Simpan sebagai
          </span>
          <ToggleGroup
            type="single"
            variant="outline"
            value={peran}
            onValueChange={(v) => v && setPeran(v as FilePeran)}
            aria-labelledby="peran-label"
          >
            <ToggleGroupItem value="jadi" className="px-3">
              File jadi
            </ToggleGroupItem>
            <ToggleGroupItem value="mentah" className="px-3">
              Bahan mentah
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:flex">
          <TombolUpload variant={utama ? "default" : "outline"} onFiles={(files) => upload.mulai(files, peran)}>
            <Upload aria-hidden="true" />
            Upload video/foto
          </TombolUpload>
          <Button variant="outline" onClick={() => drive.buka(peran)} disabled={drive.membuka}>
            {drive.membuka ? <Loader2 className="animate-spin" aria-hidden="true" /> : <HardDrive aria-hidden="true" />}
            Tambah dari Drive
          </Button>
        </div>
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">File diupload ke Google Drive kamu, folder Laci. Bahan mentah masuk subfolder mentah.</p>
      <DaftarUpload uploads={upload.uploads} onUlangi={upload.ulangi} onBuang={upload.buang} />
      {k.file.length === 0
        ? upload.uploads.length === 0 && (
            <EmptyState
              icon={FolderOpen}
              title="Belum ada file"
              description="Upload video jadi atau bahan mentahnya, atau ambil yang sudah ada di Google Drive."
            />
          )
        : grup.map(
            (g) =>
              g.list.length > 0 && (
                <div key={g.peran} className="flex flex-col gap-3">
                  <h3 className="text-sm font-medium">
                    {g.peran === "jadi" ? "File jadi" : "Bahan mentah"}{" "}
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">{g.list.length}</span>
                  </h3>
                  <ul className="columns-2 gap-3 md:columns-4 lg:columns-5">
                    {g.list.map((f) => (
                      <li key={f.id} className="mb-5 break-inside-avoid">
                        <FileTile file={f} onOpen={() => setDibuka(f)} />
                      </li>
                    ))}
                  </ul>
                </div>
              ),
          )}
      {dibuka && <FileDialog key={dibuka.id} kontenId={k.id} file={dibuka} onClose={() => setDibuka(null)} />}
    </section>
  );
}

/* ---------- 03 Caption ---------- */

function CaptionSection({ konten: k }: { konten: KontenDetail }) {
  const templateList = useTemplateList();
  const ubah = useUbahKonten(k.id);
  const [caption, setCaption] = useState(k.caption ?? "");
  const [hashtag, setHashtag] = useState(k.hashtag ?? "");
  const berubah = caption !== (k.caption ?? "") || hashtag !== (k.hashtag ?? "");

  function pakaiTemplate(id: string) {
    const t = templateList.data?.find((x) => String(x.id) === id);
    if (!t) return;
    const sebelumnya = caption;
    setCaption(isiTemplate(t.isi, { judul: k.judul, tag: k.tag, link: k.link.map((l) => l.link) }));
    // Caption lama tertimpa → beri jalan pulang.
    toast.success(
      `Template "${t.nama}" dipakai`,
      sebelumnya.trim() ? { action: { label: "Urungkan", onClick: () => setCaption(sebelumnya) } } : undefined,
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
    <section aria-labelledby="caption-label" className="flex flex-col gap-5">
      <DrawerLabel nomor={3} id="caption-label">
        Caption
      </DrawerLabel>
      <form onSubmit={simpan} className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Field
            label="Template caption"
            htmlFor="konten-template"
            hint={
              templateList.data?.length === 0
                ? "Belum ada template. Buat di menu Pengaturan."
                : "Mengganti isi caption. Link produk ikut terisi kalau sudah ditempel."
            }
          >
            <Select value="" onValueChange={pakaiTemplate} disabled={!templateList.data?.length}>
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
    <section aria-labelledby="link-label" className="flex flex-col gap-5">
      <DrawerLabel nomor={4} id="link-label" action={k.link.length > 0 && <span className={drawerMetaClass}>{k.link.length} produk</span>}>
        Link produk
      </DrawerLabel>
      {k.link.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Belum ada link. Tempel link produk yang kamu tag di video ini, biasanya setelah posting. Boleh dikosongkan.
        </p>
      )}
      {k.link.length > 0 && (
        <ul className="surface-card divide-y">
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

function PostingSection({ konten: k, utama }: { konten: KontenDetail; utama: boolean }) {
  const hapus = useHapusPosting(k.id);
  const [open, setOpen] = useState(false);
  return (
    <section aria-labelledby="posting-label" className="flex flex-col gap-5">
      <DrawerLabel nomor={5} id="posting-label" action={k.posting.length > 0 && <span className={drawerMetaClass}>{k.posting.length} kali</span>}>
        Posting
      </DrawerLabel>
      {k.posting.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum pernah diposting. Catat setiap kali konten ini diposting, boleh ke beberapa akun.</p>
      ) : (
        <ul className="surface-card divide-y">
          {k.posting.map((p) => (
            <li key={p.id} className="flex items-center gap-3 p-3 md:px-4">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-sm font-medium">{p.akunNama ?? "Tanpa akun"}</span>
                <span className="text-xs text-muted-foreground">
                  {[p.platform && PLATFORM_LABEL[p.platform], formatTanggal(p.tanggalPosting)].filter(Boolean).join(" · ")}
                </span>
              </div>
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
      <Button variant={utama ? "default" : "outline"} onClick={() => setOpen(true)} className="sm:self-start">
        <Send aria-hidden="true" />
        Tandai diposting
      </Button>
      {open && <PostingDialog konten={k} onClose={() => setOpen(false)} />}
    </section>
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
  // Default akun pertama begitu daftar akun termuat; pilihan pengguna tidak ditimpa.
  const akunDipilih = akun ?? (akunList.data?.[0] ? String(akunList.data[0].id) : TANPA_AKUN);

  function submit(e: FormEvent) {
    e.preventDefault();
    const akunId = akunDipilih === TANPA_AKUN ? null : Number(akunDipilih);
    catat.mutate(
      { akunId, platform: akunId ? null : platform, tanggalPosting: tanggal, teksLink },
      {
        onSuccess: ({ digabung, link }) => {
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
      title="Tandai diposting"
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
  const hapus = useHapusKonten(k.id);
  const navigate = useNavigate();

  function konfirmasi() {
    hapus.mutate(undefined, {
      onSuccess: () => {
        toast.success("Konten dihapus");
        navigate("/konten", { replace: true });
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  }

  return (
    <section aria-labelledby="hapus-label" className="flex flex-col gap-4">
      <DrawerLabel nomor={6} id="hapus-label">
        Keluarkan dari laci
      </DrawerLabel>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-muted-foreground">Catatan konten ini di Laci dihapus. File di Google Drive tetap aman.</p>
        <Button variant="destructive" onClick={() => setOpen(true)} className="w-full md:w-auto">
          <Trash2 aria-hidden="true" />
          Hapus konten
        </Button>
      </div>
      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title="Hapus konten ini?"
        description={`"${k.judul}" beserta catatan file, link, dan posting-nya di Laci akan dihapus. File di Google Drive tidak ikut terhapus.`}
        footer={
          <>
            <Button variant="destructive" disabled={hapus.isPending} onClick={konfirmasi}>
              {hapus.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {hapus.isPending ? "Menghapus…" : "Hapus konten"}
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

/* ---------- Ubah judul & tag ---------- */

function UbahKontenDialog({ konten: k, open, onOpenChange }: { konten: KontenDetail; open: boolean; onOpenChange: (open: boolean) => void }) {
  const ubah = useUbahKonten(k.id);
  const [judul, setJudul] = useState(k.judul);
  const [tag, setTag] = useState(k.tag.join(", "));

  function submit(e: FormEvent) {
    e.preventDefault();
    ubah.mutate(bodyDari(k, { judul, tag: pecahTag(tag) }), {
      onSuccess: () => {
        toast.success("Konten disimpan");
        onOpenChange(false);
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Ubah judul dan tag"
      description="Folder di Google Drive tidak ikut berganti nama."
      footer={
        <>
          <Button type="submit" form="ubah-konten" disabled={ubah.isPending}>
            {ubah.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {ubah.isPending ? "Menyimpan…" : "Simpan perubahan"}
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
        </>
      }
    >
      <form id="ubah-konten" onSubmit={submit} className="flex flex-col gap-4 py-1">
        <Field label="Judul" htmlFor="ubah-judul">
          <Input id="ubah-judul" required maxLength={120} value={judul} onChange={(e) => setJudul(e.target.value)} />
        </Field>
        <Field label="Tag" htmlFor="ubah-tag">
          <TagInput id="ubah-tag" value={tag} onChange={setTag} />
        </Field>
      </form>
    </ResponsiveDialog>
  );
}
