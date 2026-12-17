import { Eye, Loader2, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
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

  function konfirmasi() {
    hapus.mutate(undefined, {
      onSuccess: () => {
        toast.success("Konten dihapus");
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
      title="Hapus konten ini?"
      description={`"${k.judul}" beserta catatan file, link, dan posting-nya di Laci akan dihapus. File di Google Drive tidak ikut terhapus.`}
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
    />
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
