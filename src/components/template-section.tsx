import { FileText, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { TemplateCaption } from "@shared/api-types";
import { templateSchema } from "@shared/schemas";
import { PLACEHOLDER_LABEL, sisipkan, TEMPLATE_CONTOH, TEMPLATE_PLACEHOLDERS } from "@shared/template";
import { DrawerLabel } from "@/components/drawer-label";
import { Field } from "@/components/form-field";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/api";
import { useHapusTemplate, useSimpanTemplate, useTemplateList } from "@/lib/konten";

/** Template caption (halaman Pengaturan). Dipakai di dialog konten. */
export function TemplateSection() {
  const q = useTemplateList();
  const [form, setForm] = useState<TemplateCaption | "baru" | null>(null);
  const [hapus, setHapus] = useState<TemplateCaption | null>(null);
  const tombolTambah = (
    <Button variant="outline" onClick={() => setForm("baru")} className="self-start">
      <Plus aria-hidden="true" />
      Tambah template
    </Button>
  );

  return (
    <section aria-labelledby="template-label" className="flex flex-col gap-4">
      <DrawerLabel nomor={3} id="template-label">
        Template caption
      </DrawerLabel>
      {q.isPending ? (
        <Skeleton className="h-16 w-full rounded-xl" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Belum ada template"
          description="Simpan caption yang sering kamu pakai, lalu isi otomatis dengan judul, tag, dan link produk."
          action={tombolTambah}
        />
      ) : (
        <ul className="surface-card divide-y overflow-hidden">
          {q.data.map((t) => (
            <li key={t.id} className="flex items-center gap-2 py-1 pr-1 pl-4">
              <div className="flex min-w-0 flex-1 flex-col py-1">
                <span className="truncate text-sm font-medium">{t.nama}</span>
                <span className="line-clamp-1 text-xs text-muted-foreground">{t.isi}</span>
              </div>
              <Button variant="ghost" size="icon" aria-label={`Ubah template ${t.nama}`} onClick={() => setForm(t)}>
                <Pencil aria-hidden="true" />
              </Button>
              <Button variant="ghost" size="icon" aria-label={`Hapus template ${t.nama}`} onClick={() => setHapus(t)}>
                <Trash2 aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {q.data && q.data.length > 0 && tombolTambah}
      {form && (
        <TemplateDialog key={form === "baru" ? "baru" : form.id} template={form === "baru" ? null : form} onClose={() => setForm(null)} />
      )}
      {hapus && <HapusTemplateDialog template={hapus} onClose={() => setHapus(null)} />}
    </section>
  );
}

function TemplateDialog({ template, onClose }: { template: TemplateCaption | null; onClose: () => void }) {
  const simpan = useSimpanTemplate();
  const [nama, setNama] = useState(template?.nama ?? "");
  const [isi, setIsi] = useState(template?.isi ?? "");
  const [errors, setErrors] = useState<{ nama?: string; isi?: string }>({});
  const isiRef = useRef<HTMLTextAreaElement>(null);

  function pakaiContoh(c: (typeof TEMPLATE_CONTOH)[number]) {
    setIsi(c.isi);
    if (!nama.trim()) setNama(c.nama);
  }

  /** Placeholder masuk di posisi kursor (atau menggantikan teks yang diseleksi), lalu fokus kembali ke isian. */
  function sisip(placeholder: string) {
    const el = isiRef.current;
    const r = sisipkan(isi, el?.selectionStart ?? isi.length, el?.selectionEnd ?? isi.length, placeholder);
    setIsi(r.teks);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(r.kursor, r.kursor);
    });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const r = templateSchema.safeParse({ nama, isi });
    if (!r.success) {
      const f = r.error.flatten().fieldErrors;
      return setErrors({ nama: f.nama?.[0], isi: f.isi?.[0] });
    }
    setErrors({});
    simpan.mutate(
      { id: template?.id, body: r.data },
      {
        onSuccess: () => {
          toast.success("Template disimpan");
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
      title={template ? "Ubah template" : "Tambah template"}
      footer={
        <>
          <Button type="submit" form="form-template" disabled={simpan.isPending}>
            {simpan.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {simpan.isPending ? "Menyimpan…" : "Simpan template"}
          </Button>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
        </>
      }
    >
      <form id="form-template" onSubmit={submit} className="flex flex-col gap-4 py-1">
        <Field label="Nama template" htmlFor="template-nama" error={errors.nama}>
          <Input
            id="template-nama"
            autoFocus
            maxLength={60}
            placeholder="Review singkat"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            aria-invalid={!!errors.nama}
            aria-describedby={errors.nama ? "template-nama-error" : undefined}
          />
        </Field>
        {!isi.trim() && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">Mulai dari contoh</p>
            <div className="flex flex-wrap gap-2">
              {TEMPLATE_CONTOH.map((c) => (
                <Button key={c.nama} type="button" variant="outline" onClick={() => pakaiContoh(c)}>
                  {c.nama}
                </Button>
              ))}
            </div>
          </div>
        )}
        <Field label="Isi" htmlFor="template-isi" error={errors.isi} hint="Bagian dalam kurung kurawal terisi otomatis dari data konten.">
          <Textarea
            ref={isiRef}
            id="template-isi"
            rows={5}
            maxLength={2200}
            placeholder="Tulis caption kamu, atau pilih contoh di atas."
            value={isi}
            onChange={(e) => setIsi(e.target.value)}
            aria-invalid={!!errors.isi}
            aria-describedby={errors.isi ? "template-isi-error" : undefined}
          />
        </Field>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium" id="template-sisip-label">
            Sisipkan di posisi kursor
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="template-sisip-label">
            {TEMPLATE_PLACEHOLDERS.map((p) => (
              <Button key={p} type="button" variant="outline" onClick={() => sisip(p)}>
                <Plus aria-hidden="true" />
                {PLACEHOLDER_LABEL[p]}
              </Button>
            ))}
          </div>
        </div>
      </form>
    </ResponsiveDialog>
  );
}

function HapusTemplateDialog({ template, onClose }: { template: TemplateCaption; onClose: () => void }) {
  const hapus = useHapusTemplate();
  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title="Hapus template ini?"
      description={`Template "${template.nama}" dihapus. Caption konten yang sudah memakainya tidak berubah.`}
      footer={
        <>
          <Button
            variant="destructive"
            disabled={hapus.isPending}
            onClick={() =>
              hapus.mutate(template.id, {
                onSuccess: () => {
                  toast.success("Template dihapus");
                  onClose();
                },
                onError: (err) => toast.error(errorMessage(err)),
              })
            }
          >
            {hapus.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {hapus.isPending ? "Menghapus…" : "Hapus template"}
          </Button>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
        </>
      }
    />
  );
}
