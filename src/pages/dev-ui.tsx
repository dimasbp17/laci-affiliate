import { FolderOpen, Package } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DrawerLabel, drawerActionClass } from "@/components/drawer-label";
import { IndexCard, KodeProduk } from "@/components/index-card";
import { Logo, LogoMark } from "@/components/logo";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { EmptyState, ErrorState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

/** Kelas statis supaya terbaca Tailwind. */
const SWATCHES = [
  ["background", "bg-background"],
  ["card", "bg-card"],
  ["muted", "bg-muted"],
  ["border", "bg-border"],
  ["primary", "bg-primary"],
  ["tint", "bg-tint"],
  ["ink", "bg-ink"],
  ["heat-0", "bg-heat-0"],
  ["heat-1", "bg-heat-1"],
  ["heat-2", "bg-heat-2"],
  ["heat-3", "bg-heat-3"],
  ["heat-4", "bg-heat-4"],
  ["status-baru", "bg-status-baru"],
  ["status-pernah", "bg-status-pernah"],
  ["status-invalid", "bg-status-invalid"],
  ["status-siap", "bg-status-siap"],
] as const;

/** Acuan visual DESIGN v2 (hanya saat development). Ganti tema untuk melihat mode gelap. */
export function DevUiPage() {
  const [open, setOpen] = useState(false);
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 md:px-8">
      <title>Komponen · Laci</title>
      <header className="flex flex-col gap-4">
        <Logo />
        <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">Komponen dasar</h1>
        <div className="max-w-md">
          <ThemeToggle />
        </div>
      </header>

      <section className="flex flex-col gap-4">
        <DrawerLabel nomor={1}>Warna</DrawerLabel>
        <div className="grid grid-cols-4 gap-3 md:grid-cols-8">
          {SWATCHES.map(([name, cls]) => (
            <div key={name} className="flex flex-col gap-1.5">
              <div className={`h-12 rounded-xl ring-1 ring-border ring-inset ${cls}`} />
              <span className="font-mono text-[11px] text-muted-foreground">{name}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <DrawerLabel nomor={2}>Tipografi</DrawerLabel>
        <p className="font-display text-2xl font-semibold tracking-tight md:text-3xl">Judul halaman · Bricolage Grotesque</p>
        <p className="font-display text-4xl font-semibold tracking-tight tabular-nums md:text-5xl">1.284</p>
        <p className="text-base font-semibold">Judul seksi · Geist</p>
        <p className="text-sm">Teks isi Geist 14px untuk paragraf, tombol, dan form.</p>
        <p className="text-xs text-muted-foreground">Meta · 3 konten · terakhir 12 Des</p>
        <KodeProduk shopId="123456" itemId="987654321" />
      </section>

      <section className="flex flex-col gap-4">
        <DrawerLabel nomor={3} action={<a href="#" className={drawerActionClass}>Lihat semua</a>}>
          Label laci & logo
        </DrawerLabel>
        <div className="flex items-center gap-6">
          <LogoMark className="size-16" />
          <Logo size="lg" />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <DrawerLabel nomor={4}>Badge status</DrawerLabel>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status="baru" />
          <StatusBadge status="sudah_ada" label="Pernah · 12 Des" />
          <StatusBadge status="tidak_valid" />
          <StatusBadge status="draft" />
          <StatusBadge status="siap" />
          <StatusBadge status="diposting" />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <DrawerLabel nomor={5}>Permukaan & kartu indeks</DrawerLabel>
        <div className="grid gap-4 md:grid-cols-3">
          <IndexCard tab={<KodeProduk shopId="123456" itemId="987654321" />}>
            <div className="flex gap-3">
              <span className="flex size-18 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <Package className="size-6" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-col gap-1">
                <span className="line-clamp-2 text-sm font-medium">Kaos Polos Cotton Combed 30s</span>
                <span className="text-sm tabular-nums">Rp45.000</span>
                <span className="text-xs text-muted-foreground">3 konten · terakhir 12 Des</span>
              </div>
            </div>
          </IndexCard>
          <IndexCard tone="pernah" tab="Pernah · 12 Des">
            <p className="text-sm font-medium">Hasil cek: kartu indeks dengan tab status</p>
          </IndexCard>
          <div className="rounded-2xl bg-tint p-4 text-tint-foreground md:p-5">
            <p className="text-sm font-medium">Panel tint</p>
            <Input className="mt-3" placeholder="Tempel link Shopee" aria-label="Contoh input" />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <DrawerLabel nomor={6}>Tombol, dialog, toast</DrawerLabel>
        <div className="flex flex-wrap gap-2">
          <Button>Cek link</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline" onClick={() => setOpen(true)}>
            Buka dialog
          </Button>
          <Button variant="ghost" onClick={() => toast.success("Caption disalin")}>
            Tampilkan toast
          </Button>
          <Button variant="destructive">Hapus produk</Button>
          <Button disabled>Mengecek…</Button>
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
      </section>

      <section className="flex flex-col gap-4">
        <DrawerLabel nomor={7}>Kosong, memuat, error</DrawerLabel>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="surface-card">
            <EmptyState
              icon={FolderOpen}
              title="Belum ada konten"
              description="Upload video atau pilih dari Google Drive."
              action={<Button variant="outline">Tambah dari Drive</Button>}
            />
          </div>
          <div className="surface-card flex items-center gap-3 p-4">
            <Skeleton className="size-18 rounded-xl" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
          <ErrorState error="File tidak ditemukan di Drive. Mungkin sudah dihapus atau dipindah; tambahkan ulang dari Drive." onRetry={() => {}} />
        </div>
      </section>
    </main>
  );
}
