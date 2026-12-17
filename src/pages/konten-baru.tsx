import { Film, ImageIcon, Loader2, Upload, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { tipeDariMime, type FilePeran } from "@shared/konten";
import { kontenCreateSchema } from "@shared/schemas";
import { pecahTag } from "@shared/tag";
import { DrawerLabel } from "@/components/drawer-label";
import { Field, fieldAria } from "@/components/form-field";
import { TombolUpload } from "@/components/konten-upload";
import { PageHeader } from "@/components/page-header";
import { TagInput } from "@/components/tag-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { errorMessage } from "@/lib/api";
import { useBuatKonten } from "@/lib/konten";
import type { StateFileBaru } from "@/pages/konten-detail";

const ukuran = (b: number) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(b / 1e6))} MB`);

/**
 * Buat konten: judul + tag + file (opsional). Simpan → pindah ke detail; file yang dipilih diupload di sana
 * (lewat state navigasi), supaya progres upload tampil di tempat file itu nanti berada.
 */
export function KontenBaruPage() {
  const buat = useBuatKonten();
  const navigate = useNavigate();
  const [judul, setJudul] = useState("");
  const [tag, setTag] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [peran, setPeran] = useState<FilePeran>("jadi");
  const [error, setError] = useState<{ judul?: string; tag?: string }>({});

  function pilih(baru: File[]) {
    const media = baru.filter((f) => tipeDariMime(f.type));
    if (media.length < baru.length) toast.error("File selain video dan foto dilewati");
    setFiles((f) => [...f, ...media]);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const hasil = kontenCreateSchema.safeParse({ judul, tag: pecahTag(tag) });
    if (!hasil.success) {
      const err: typeof error = {};
      for (const i of hasil.error.issues) err[i.path[0] as "judul" | "tag"] ??= i.message;
      return setError(err);
    }
    setError({});
    buat.mutate(hasil.data, {
      onSuccess: ({ konten }) => {
        const state: StateFileBaru | null = files.length ? { files, peran } : null;
        // replace: tombol kembali dari detail tidak kembali ke form yang sudah tersimpan.
        navigate(`/konten/${konten.id}`, { replace: true, state });
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  }

  return (
    <>
      <PageHeader title="Buat konten" back="/konten" />
      <form onSubmit={submit} noValidate className="flex flex-col gap-8">
        <section aria-labelledby="isi-label" className="flex flex-col gap-5">
          <DrawerLabel nomor={1} id="isi-label">
            Konten
          </DrawerLabel>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Judul" htmlFor="judul" error={error.judul} hint="Satu konten = satu video. Contoh: Review lampu tidur sensor gerak.">
              <Input {...fieldAria("judul", error.judul)} maxLength={120} value={judul} onChange={(e) => setJudul(e.target.value)} autoFocus />
            </Field>
            <Field
              label="Tag (opsional)"
              htmlFor="tag"
              error={error.tag}
              hint="Pisahkan dengan koma. Dipakai untuk mengelompokkan dan mencari konten."
            >
              <TagInput id="tag" value={tag} onChange={setTag} />
            </Field>
          </div>
        </section>

        <section aria-labelledby="file-label" className="flex flex-col gap-5">
          <DrawerLabel nomor={2} id="file-label">
            File (opsional)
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
            <TombolUpload variant="outline" onFiles={pilih}>
              <Upload aria-hidden="true" />
              Pilih video/foto
            </TombolUpload>
          </div>
          {files.length === 0 ? (
            <p className="text-sm text-muted-foreground">Boleh dilewati. File juga bisa ditambahkan nanti dari halaman konten.</p>
          ) : (
            <ul className="flex flex-col divide-y rounded-xl border" aria-label="File yang akan diupload">
              {files.map((f, i) => (
                <li key={`${f.name}-${f.size}-${i}`} className="flex items-center gap-3 p-3">
                  {f.type.startsWith("video/") ? (
                    <Film className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  ) : (
                    <ImageIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  )}
                  <span className="min-w-0 flex-1 truncate text-sm">{f.name}</span>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">{ukuran(f.size)}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Batal pilih ${f.name}`}
                    onClick={() => setFiles((l) => l.filter((_, j) => j !== i))}
                  >
                    <X aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="sticky bottom-20 z-10 -mx-4 border-t bg-background px-4 py-3 md:static md:mx-0 md:border-0 md:p-0">
          <Button type="submit" disabled={buat.isPending} className="w-full md:w-auto">
            {buat.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {buat.isPending ? "Menyimpan…" : files.length ? `Simpan & upload ${files.length} file` : "Simpan konten"}
          </Button>
        </div>
      </form>
    </>
  );
}
