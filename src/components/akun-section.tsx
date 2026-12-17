import { Loader2, Pencil, Plus, Trash2, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { Akun } from "@shared/api-types";
import { PLATFORM_LABEL, PLATFORMS, type Platform } from "@shared/konten";
import { akunSchema } from "@shared/schemas";
import { DrawerLabel } from "@/components/drawer-label";
import { Field } from "@/components/form-field";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api";
import { useAkunList, useHapusAkun, useSimpanAkun } from "@/lib/konten";

/** Akun media sosial tempat konten diposting (halaman Pengaturan). */
export function AkunSection() {
  const q = useAkunList();
  // null = tertutup, "baru" = tambah, Akun = ubah.
  const [form, setForm] = useState<Akun | "baru" | null>(null);
  const [hapus, setHapus] = useState<Akun | null>(null);

  return (
    <section aria-labelledby="akun-label" className="flex flex-col gap-4">
      <DrawerLabel nomor={2} id="akun-label">
        Akun posting
      </DrawerLabel>
      {q.isPending ? (
        <Skeleton className="h-16 w-full rounded-xl" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.length === 0 ? (
        <EmptyState
          icon={UserRound}
          title="Belum ada akun"
          description="Tambahkan akun tempat kamu memposting konten, misalnya akun TikTok."
          action={
            <Button variant="outline" onClick={() => setForm("baru")}>
              <Plus aria-hidden="true" />
              Tambah akun
            </Button>
          }
        />
      ) : (
        <ul className="surface-card divide-y overflow-hidden">
          {q.data.map((a) => (
            <li key={a.id} className="flex items-center gap-2 py-1 pr-1 pl-4">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{a.namaAkun}</span>
                <span className="text-xs text-muted-foreground">{PLATFORM_LABEL[a.platform]}</span>
              </div>
              <Button variant="ghost" size="icon" aria-label={`Ubah akun ${a.namaAkun}`} onClick={() => setForm(a)}>
                <Pencil aria-hidden="true" />
              </Button>
              <Button variant="ghost" size="icon" aria-label={`Hapus akun ${a.namaAkun}`} onClick={() => setHapus(a)}>
                <Trash2 aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {q.data && q.data.length > 0 && (
        <Button variant="outline" onClick={() => setForm("baru")} className="self-start">
          <Plus aria-hidden="true" />
          Tambah akun
        </Button>
      )}
      {form && <AkunDialog key={form === "baru" ? "baru" : form.id} akun={form === "baru" ? null : form} onClose={() => setForm(null)} />}
      {hapus && <HapusAkunDialog akun={hapus} onClose={() => setHapus(null)} />}
    </section>
  );
}

function AkunDialog({ akun, onClose }: { akun: Akun | null; onClose: () => void }) {
  const simpan = useSimpanAkun();
  const [namaAkun, setNamaAkun] = useState(akun?.namaAkun ?? "");
  const [platform, setPlatform] = useState<Platform | "">(akun?.platform ?? "");
  const [errors, setErrors] = useState<{ namaAkun?: string; platform?: string }>({});

  function submit(e: FormEvent) {
    e.preventDefault();
    const r = akunSchema.safeParse({ namaAkun, platform });
    if (!r.success) {
      const f = r.error.flatten().fieldErrors;
      return setErrors({ namaAkun: f.namaAkun?.[0], platform: f.platform?.[0] });
    }
    setErrors({});
    simpan.mutate(
      { id: akun?.id, body: r.data },
      {
        onSuccess: () => {
          toast.success("Akun disimpan");
          onClose();
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  }

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={akun ? "Ubah akun" : "Tambah akun"}
      footer={
        <>
          <Button type="submit" form="form-akun" disabled={simpan.isPending}>
            {simpan.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {simpan.isPending ? "Menyimpan…" : "Simpan akun"}
          </Button>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
        </>
      }
    >
      <form id="form-akun" onSubmit={submit} className="flex flex-col gap-4 py-1">
        <Field label="Nama akun" htmlFor="akun-nama" error={errors.namaAkun}>
          <Input
            id="akun-nama"
            autoFocus
            maxLength={60}
            placeholder="@tokokamu"
            value={namaAkun}
            onChange={(e) => setNamaAkun(e.target.value)}
            aria-invalid={!!errors.namaAkun}
            aria-describedby={errors.namaAkun ? "akun-nama-error" : undefined}
          />
        </Field>
        <Field label="Platform" htmlFor="akun-platform" error={errors.platform}>
          <Select value={platform} onValueChange={(v) => setPlatform(v as Platform)}>
            <SelectTrigger
              id="akun-platform"
              className="w-full"
              aria-invalid={!!errors.platform}
              aria-describedby={errors.platform ? "akun-platform-error" : undefined}
            >
              <SelectValue placeholder="Pilih platform" />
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
      </form>
    </ResponsiveDialog>
  );
}

function HapusAkunDialog({ akun, onClose }: { akun: Akun; onClose: () => void }) {
  const hapus = useHapusAkun();
  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title="Hapus akun ini?"
      description={`Akun "${akun.namaAkun}" dihapus dari Laci. Konten yang memakai akun ini tetap ada, hanya tanpa akun.`}
      footer={
        <>
          <Button
            variant="destructive"
            disabled={hapus.isPending}
            onClick={() =>
              hapus.mutate(akun.id, {
                onSuccess: () => {
                  toast.success("Akun dihapus");
                  onClose();
                },
                onError: (err) => toast.error(errorMessage(err)),
              })
            }
          >
            {hapus.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {hapus.isPending ? "Menghapus…" : "Hapus akun"}
          </Button>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
        </>
      }
    />
  );
}
