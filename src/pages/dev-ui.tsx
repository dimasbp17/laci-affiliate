import { FolderOpen } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { EmptyState, ErrorState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

/** Kelas statis supaya terbaca Tailwind. */
const SWATCHES = [
  ["primary", "bg-primary"],
  ["secondary", "bg-secondary"],
  ["muted", "bg-muted"],
  ["accent", "bg-accent"],
  ["destructive", "bg-destructive"],
  ["border", "bg-border"],
  ["status-baru", "bg-status-baru"],
  ["status-baru-soft", "bg-status-baru-soft"],
  ["status-pernah", "bg-status-pernah"],
  ["status-pernah-soft", "bg-status-pernah-soft"],
  ["status-invalid", "bg-status-invalid"],
  ["status-invalid-soft", "bg-status-invalid-soft"],
  ["status-siap", "bg-status-siap"],
  ["status-siap-soft", "bg-status-siap-soft"],
] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Acuan visual DESIGN.md (hanya saat development). Ganti tema untuk melihat mode gelap. */
export function DevUiPage() {
  const [open, setOpen] = useState(false);
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 md:px-6">
      <title>Komponen · Laci</title>
      <header className="flex flex-col gap-3">
        <Logo />
        <h1 className="text-xl font-semibold md:text-2xl">Komponen dasar</h1>
        <div className="max-w-md">
          <ThemeToggle />
        </div>
      </header>

      <Section title="Warna">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-7">
          {SWATCHES.map(([name, cls]) => (
            <div key={name} className="flex flex-col gap-1">
              <div className={`h-12 rounded-lg border ${cls}`} />
              <span className="text-xs text-muted-foreground">{name}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Tipografi">
        <p className="text-xl font-semibold md:text-2xl">Judul halaman</p>
        <p className="text-base font-semibold">Judul seksi / kartu</p>
        <p className="text-sm">Teks isi minimal 14px.</p>
        <p className="text-xs text-muted-foreground">Keterangan / meta</p>
        <p className="text-2xl font-semibold tabular-nums">Rp1.234.500</p>
      </Section>

      <Section title="Badge status">
        <div className="flex flex-wrap gap-2">
          <StatusBadge status="baru" />
          <StatusBadge status="sudah_ada" label="Pernah · 12 Des" />
          <StatusBadge status="tidak_valid" />
          <StatusBadge status="draft" />
          <StatusBadge status="siap" />
          <StatusBadge status="diposting" />
        </div>
      </Section>

      <Section title="Tombol">
        <div className="flex flex-wrap gap-2">
          <Button>Cek link</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Hapus produk</Button>
          <Button disabled>Mengecek…</Button>
        </div>
      </Section>

      <Section title="Dialog & toast">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setOpen(true)}>
            Buka dialog
          </Button>
          <Button variant="outline" onClick={() => toast.success("Caption disalin")}>
            Tampilkan toast
          </Button>
        </div>
        <ResponsiveDialog
          open={open}
          onOpenChange={setOpen}
          title="Hapus produk ini?"
          description="Data konten di Laci ikut terhapus. File di Google Drive tidak ikut terhapus."
          footer={
            <>
              <Button variant="destructive" onClick={() => setOpen(false)}>
                Hapus produk
              </Button>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Batal
              </Button>
            </>
          }
        />
      </Section>

      <Section title="Kosong · memuat · error">
        <EmptyState icon={FolderOpen} title="Belum ada konten. Tambahkan dari Google Drive." action={<Button>Tambah dari Drive</Button>} />
        <div className="flex items-center gap-3 rounded-xl border p-4">
          <Skeleton className="size-16 rounded-lg" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
        <ErrorState error="File tidak ditemukan di Drive. Mungkin sudah dihapus atau dipindah; tambahkan ulang dari Drive." onRetry={() => {}} />
      </Section>
    </main>
  );
}
