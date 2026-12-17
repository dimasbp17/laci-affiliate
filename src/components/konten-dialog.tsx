import { CircleAlert, Copy, ExternalLink, Film, ImageIcon, Loader2, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { Konten, ProdukItem } from "@shared/api-types";
import { KONTEN_STATUS, PLATFORM_LABEL, PLATFORMS, type KontenStatus, type Platform } from "@shared/konten";
import { toWIBDate } from "@shared/lib/date";
import { isiTemplate } from "@shared/template";
import { Field } from "@/components/form-field";
import { KontenThumb } from "@/components/konten-thumb";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { StatusBadge } from "@/components/status-badge";
import { TanggalPicker } from "@/components/tanggal-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { errorMessage } from "@/lib/api";
import { useAkunList, useHapusKonten, useKontenDrive, useTemplateList, useUbahKonten } from "@/lib/konten";

/** Radix Select tidak menerima value kosong. */
const KOSONG = "none";

/** Pratinjau + ubah status/akun/platform/tanggal/caption satu konten. Pasang dengan key per konten. */
export function KontenDialog({ konten: k, produk, onClose }: { konten: Konten; produk: ProdukItem; onClose: () => void }) {
  const akunList = useAkunList();
  const templateList = useTemplateList();
  const ubah = useUbahKonten();
  const [form, setForm] = useState({
    status: k.status,
    akunId: k.akunId ? String(k.akunId) : KOSONG,
    platform: k.platform ?? KOSONG,
    tanggalPosting: k.tanggalPosting ? toWIBDate(k.tanggalPosting) : "",
    caption: k.caption ?? "",
    hashtag: k.hashtag ?? "",
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  function submit(e: FormEvent) {
    e.preventDefault();
    const body = {
      status: form.status,
      akunId: form.akunId === KOSONG ? null : Number(form.akunId),
      platform: form.platform === KOSONG ? null : (form.platform as Platform),
      tanggalPosting: form.tanggalPosting || null,
      caption: form.caption,
      hashtag: form.hashtag,
    };
    ubah.mutate(
      { id: k.id, body },
      {
        onSuccess: () => {
          toast.success("Konten disimpan");
          onClose();
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  }

  function pakaiTemplate(id: string) {
    const t = templateList.data?.find((x) => String(x.id) === id);
    if (!t) return;
    const sebelumnya = form.caption;
    set({ caption: isiTemplate(t.isi, produk) });
    // Caption lama tertimpa → beri jalan pulang.
    toast.success(`Template "${t.nama}" dipakai`, sebelumnya.trim() ? { action: { label: "Urungkan", onClick: () => set({ caption: sebelumnya }) } } : undefined);
  }

  async function salin() {
    const teks = [form.caption.trim(), form.hashtag.trim()].filter(Boolean).join("\n\n");
    if (!teks) return toast.error("Caption dan hashtag masih kosong");
    try {
      await navigator.clipboard.writeText(teks);
      toast.success("Caption disalin");
    } catch {
      toast.error("Tidak bisa menyalin. Salin manual dari kolom caption.");
    }
  }

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={k.namaFile}
      footer={
        <>
          <Button type="submit" form="ubah-konten" disabled={ubah.isPending}>
            {ubah.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {ubah.isPending ? "Menyimpan…" : "Simpan konten"}
          </Button>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
        </>
      }
    >
      <div className="flex max-h-[65dvh] flex-col gap-4 overflow-y-auto py-1">
        <Pratinjau konten={k} />
        <form id="ubah-konten" onSubmit={submit} className="flex flex-col gap-4">
          <Field label="Status" htmlFor="konten-status">
            <ToggleGroup
              id="konten-status"
              type="single"
              variant="outline"
              value={form.status}
              onValueChange={(v) => {
                if (!v) return;
                const status = v as KontenStatus;
                // Diposting tanpa tanggal → hari ini, sama dengan aturan di server.
                set({ status, tanggalPosting: status === "diposting" && !form.tanggalPosting ? toWIBDate() : form.tanggalPosting });
              }}
              className="w-full"
            >
              {KONTEN_STATUS.map((s) => (
                <ToggleGroupItem key={s} value={s} className="flex-1">
                  <StatusBadge status={s} className="bg-transparent px-0" />
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field
              label="Akun"
              htmlFor="konten-akun"
              hint={akunList.data?.length === 0 ? "Belum ada akun. Tambah di menu Pengaturan." : undefined}
            >
              <Select
                value={form.akunId}
                onValueChange={(v) => {
                  const a = akunList.data?.find((x) => String(x.id) === v);
                  // Akun dipilih → platform ikut akun itu (masih bisa diganti).
                  set({ akunId: v, platform: a ? a.platform : form.platform });
                }}
              >
                <SelectTrigger id="konten-akun" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={KOSONG}>Tanpa akun</SelectItem>
                  {akunList.data?.map((a) => (
                    <SelectItem key={a.id} value={String(a.id)}>
                      {a.namaAkun} · {PLATFORM_LABEL[a.platform]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Platform" htmlFor="konten-platform">
              <Select value={form.platform} onValueChange={(v) => set({ platform: v as Platform | typeof KOSONG })}>
                <SelectTrigger id="konten-platform" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={KOSONG}>Belum dipilih</SelectItem>
                  {PLATFORMS.map((p) => (
                    <SelectItem key={p} value={p}>
                      {PLATFORM_LABEL[p]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Tanggal posting" htmlFor="konten-tanggal" hint="Kosongkan kalau belum diposting.">
            <div className="flex gap-2">
              <TanggalPicker id="konten-tanggal" value={form.tanggalPosting} onChange={(v) => set({ tanggalPosting: v })} />
              {form.tanggalPosting && (
                <Button variant="ghost" onClick={() => set({ tanggalPosting: "" })}>
                  Kosongkan
                </Button>
              )}
            </div>
          </Field>
          <Field
            label="Template caption"
            htmlFor="konten-template"
            hint={templateList.data?.length === 0 ? "Belum ada template. Buat di menu Pengaturan." : "Mengganti isi caption di bawah."}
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
          <Field label="Caption" htmlFor="konten-caption">
            <Textarea id="konten-caption" rows={4} maxLength={2200} value={form.caption} onChange={(e) => set({ caption: e.target.value })} />
          </Field>
          <Field label="Hashtag" htmlFor="konten-hashtag">
            <Input
              id="konten-hashtag"
              maxLength={500}
              placeholder="#racunshopee #shopeehaul"
              value={form.hashtag}
              onChange={(e) => set({ hashtag: e.target.value })}
            />
          </Field>
          <Button variant="outline" onClick={salin} className="md:self-start">
            <Copy aria-hidden="true" />
            Salin caption + hashtag
          </Button>
        </form>
        <HapusKonten konten={k} onDone={onClose} />
      </div>
    </ResponsiveDialog>
  );
}

/** Video diputar lewat pemutar Drive; foto memakai thumbnail besar. Error Drive tampil dengan langkah perbaikan. */
function Pratinjau({ konten: k }: { konten: Konten }) {
  const drive = useKontenDrive(k.id);
  const video = k.tipe === "video";

  if (drive.isError) {
    return (
      <div role="alert" className="flex gap-3 rounded-lg bg-status-invalid-soft p-3 text-sm text-status-invalid">
        <CircleAlert className="size-5 shrink-0" aria-hidden="true" />
        <p>{errorMessage(drive.error)}</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-2">
      {video ? (
        <iframe
          src={`https://drive.google.com/file/d/${encodeURIComponent(k.gdriveFileId)}/preview`}
          title={`Pratinjau ${k.namaFile}`}
          allow="autoplay; fullscreen"
          className="aspect-9/16 max-h-[50dvh] w-full max-w-xs rounded-lg border-0 bg-muted"
        />
      ) : (
        <KontenThumb
          kontenId={k.id}
          alt={k.namaFile}
          large
          fallbackIcon={video ? Film : ImageIcon}
          className="aspect-square max-h-[50dvh] w-full max-w-xs rounded-lg"
        />
      )}
      {drive.data && (
        <a
          href={drive.data.webViewLink}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded text-sm text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
        >
          Buka di Google Drive
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

function HapusKonten({ konten: k, onDone }: { konten: Konten; onDone: () => void }) {
  const [yakin, setYakin] = useState(false);
  const hapus = useHapusKonten();
  if (!yakin) {
    return (
      <Button variant="ghost" className="text-destructive md:self-start" onClick={() => setYakin(true)}>
        <Trash2 aria-hidden="true" />
        Hapus konten
      </Button>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-destructive/40 p-3">
      <p className="text-sm">Hapus konten ini dari Laci? File di Google Drive tidak ikut terhapus.</p>
      <div className="flex flex-col gap-2 md:flex-row">
        <Button
          variant="destructive"
          disabled={hapus.isPending}
          onClick={() =>
            hapus.mutate(k.id, {
              onSuccess: () => {
                toast.success("Konten dihapus");
                onDone();
              },
              onError: (err) => toast.error(errorMessage(err)),
            })
          }
        >
          {hapus.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {hapus.isPending ? "Menghapus…" : "Hapus konten"}
        </Button>
        <Button variant="outline" onClick={() => setYakin(false)}>
          Batal
        </Button>
      </div>
    </div>
  );
}
