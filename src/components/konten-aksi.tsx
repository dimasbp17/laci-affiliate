import { Clapperboard, Eye, HardDrive, Loader2, Trash2, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import type { KontenDetail } from "@shared/api-types";
import { pecahTag } from "@shared/tag";
import { Field } from "@/components/form-field";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { TagInput } from "@/components/tag-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { bodyDari, useHapusKonten, useUbahKonten } from "@/lib/konten";
import { cn } from "@/lib/utils";

type KontenRef = { id: number; judul: string };

export function UbahKontenDialog({ konten: k, open, onOpenChange }: { konten: KontenDetail; open: boolean; onOpenChange: (open: boolean) => void }) {
  const ubah = useUbahKonten(k.id);
  const [judul, setJudul] = useState(k.judul);
  const [tag, setTag] = useState(k.tag.join(", "));
  // Isian mulai dari data terbaru setiap dialog dibuka. Bukan lewat key: remount saat data tersimpan memutus onSuccess.
  useEffect(() => {
    if (!open) return;
    setJudul(k.judul);
    setTag(k.tag.join(", "));
  }, [open]);

  function submit(e: FormEvent) {
    e.preventDefault();
    ubah.mutate(bodyDari(k, { judul, tag: pecahTag(tag) }), {
      onSuccess: (r) => {
        toast.success("Konten disimpan", { description: r.folder === "diganti" ? "Nama folder di Google Drive ikut diganti." : undefined });
        if (r.folder === "gagal") toast.warning("Nama folder di Google Drive tidak bisa diganti. Ganti sendiri dari Google Drive kalau perlu.");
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
      description="Nama folder konten di Google Drive ikut menyesuaikan judul."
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

export function HapusKontenDialog({
  konten: k,
  open,
  onOpenChange,
  onDihapus,
}: {
  konten: KontenRef;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDihapus?: () => void;
}) {
  const hapus = useHapusKonten(k.id);
  const [sampah, setSampah] = useState(false);
  // Pilihan buang ke sampah selalu mulai dari "tidak" setiap dialog dibuka.
  useEffect(() => {
    if (open) setSampah(false);
  }, [open]);

  function konfirmasi() {
    hapus.mutate(sampah, {
      onSuccess: (h) => {
        const s = h.sampah;
        toast.success("Konten dihapus", {
          description:
            s &&
            [s.dipindah && `${s.dipindah} file dipindahkan ke sampah Drive`, s.dilewati && `${s.dilewati} file dilewati karena dipakai konten lain`]
              .filter(Boolean)
              .join(" · "),
        });
        if (s?.gagal) toast.warning(`${s.gagal} file tidak bisa dipindahkan ke sampah. Hapus sendiri dari Google Drive kalau perlu.`);
        onOpenChange(false);
        onDihapus?.();
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={
        <span className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-status-invalid-soft text-destructive">
            <Trash2 className="size-5" aria-hidden="true" />
          </span>
          Hapus konten ini?
        </span>
      }
      description="Tindakan ini tidak bisa dibatalkan."
      footer={
        <>
          <Button variant="destructive" disabled={hapus.isPending} onClick={konfirmasi}>
            {hapus.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {hapus.isPending ? "Menghapus…" : "Hapus konten"}
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4 py-1">
        <p className="flex items-center gap-3 rounded-xl bg-muted px-3 py-2.5">
          <Clapperboard className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="line-clamp-2 text-sm font-medium">{k.judul}</span>
        </p>
        <div className="grid gap-4 text-sm sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">Dihapus dari Laci</p>
            <ul className="flex flex-col gap-1.5">
              {["Judul, tag, dan caption", "Catatan file", "Link produk", "Riwayat posting"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <X className="size-4 shrink-0 text-destructive" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-2">
            <p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">{sampah ? "Ke sampah Drive" : "Tetap aman"}</p>
            {sampah ? (
              <p className="flex items-start gap-2">
                <Trash2 className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
                Video, foto, dan folder konten ini. Masih bisa dipulihkan dari sampah Drive selama 30 hari.
              </p>
            ) : (
              <p className="flex items-start gap-2">
                <HardDrive className="mt-0.5 size-4 shrink-0 text-status-baru" aria-hidden="true" />
                Video dan foto di Google Drive kamu tidak ikut terhapus.
              </p>
            )}
          </div>
        </div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 has-checked:border-destructive/40 has-checked:bg-status-invalid-soft">
          <input
            type="checkbox"
            checked={sampah}
            onChange={(e) => setSampah(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-destructive"
          />
          <span className="flex flex-col gap-0.5 text-sm">
            <span className="font-medium">Pindahkan juga file-nya ke sampah Google Drive</span>
            <span className="text-xs text-muted-foreground">File yang juga dipakai konten lain tidak disentuh.</span>
          </span>
        </label>
      </div>
    </ResponsiveDialog>
  );
}

/** Tombol ikon detail & hapus untuk satu konten di daftar (tabel & kartu). */
export function KontenAksi({ konten: k, className }: { konten: KontenRef; className?: string }) {
  const [hapus, setHapus] = useState(false);
  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Button asChild variant="ghost" size="icon" className="size-10 shrink-0 md:size-9">
        <Link to={`/konten/${k.id}`} aria-label={`Detail ${k.judul}`} title="Lihat detail">
          <Eye aria-hidden="true" />
        </Link>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-10 shrink-0 hover:text-destructive md:size-9"
        aria-label={`Hapus ${k.judul}`}
        title="Hapus konten"
        onClick={() => setHapus(true)}
      >
        <Trash2 aria-hidden="true" />
      </Button>
      <HapusKontenDialog konten={k} open={hapus} onOpenChange={setHapus} />
    </div>
  );
}
