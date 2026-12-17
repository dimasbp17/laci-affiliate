import { Loader2, LogOut, Palette, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { AkunSection } from "@/components/akun-section";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { TemplateSection } from "@/components/template-section";
import { Avatar } from "@/components/layout/app-sidebar";
import { DrawerLabel } from "@/components/drawer-label";
import { PageHeader } from "@/components/page-header";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { useHapusAkun, useLogout, useMe } from "@/lib/auth";

/** Profil, akun posting, template caption, tema, keluar, hapus akun. */
export function LainnyaPage() {
  const me = useMe();
  const logout = useLogout();
  return (
    <>
      <PageHeader title="Lainnya" />
      <section aria-labelledby="profil-label" className="flex flex-col gap-4">
        <DrawerLabel nomor={1} id="profil-label">
          Profil
        </DrawerLabel>
        <div className="flex items-center gap-4 rounded-2xl bg-tint p-4 text-tint-foreground md:p-5">
          <Avatar nama={me.nama} foto={me.foto} className="size-12" />
          <div className="flex min-w-0 flex-col">
            <p className="truncate font-display text-lg font-semibold">{me.nama}</p>
            <p className="truncate text-xs text-muted-foreground">{me.email}</p>
          </div>
        </div>
      </section>

      <AkunSection />

      <TemplateSection />

      <section aria-labelledby="tampilan-label" className="flex flex-col gap-4">
        <DrawerLabel nomor={4} id="tampilan-label">
          Tampilan
        </DrawerLabel>
        <ThemeToggle />
      </section>

      <section aria-labelledby="sesi-label" className="flex flex-col gap-4">
        <DrawerLabel nomor={5} id="sesi-label">
          Sesi
        </DrawerLabel>
      <div className="flex flex-col gap-3 md:max-w-xs">
        {import.meta.env.DEV && (
          <Button asChild variant="outline">
            <Link to="/dev/ui">
              <Palette aria-hidden="true" />
              Lihat komponen (dev)
            </Link>
          </Button>
        )}
        <Button variant="outline" disabled={logout.isPending} onClick={() => logout.mutate()}>
          <LogOut aria-hidden="true" />
          Keluar
        </Button>
      </div>
      </section>

      <HapusAkun />
    </>
  );
}

/** Hapus semua data pengguna di Laci dan cabut izin Google (DELETE /api/auth/akun). File Drive tetap. */
function HapusAkun() {
  const [open, setOpen] = useState(false);
  const hapus = useHapusAkun();

  function konfirmasi() {
    hapus.mutate(undefined, { onError: (err) => toast.error(errorMessage(err)) });
  }

  return (
    <section aria-labelledby="hapus-akun-label" className="flex flex-col gap-4">
      <DrawerLabel nomor={6} id="hapus-akun-label">
        Hapus akun
      </DrawerLabel>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-muted-foreground">
          Semua produk, catatan konten, akun, dan template kamu di Laci dihapus, dan izin Google dicabut. File di Google Drive tetap aman.
        </p>
        <Button variant="destructive" onClick={() => setOpen(true)} className="w-full md:w-auto">
          <Trash2 aria-hidden="true" />
          Hapus akun
        </Button>
      </div>
      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title="Hapus akun Laci?"
        description="Semua data kamu di Laci dihapus permanen dan tidak bisa dikembalikan. File di Google Drive tidak ikut terhapus."
        footer={
          <>
            <Button variant="destructive" disabled={hapus.isPending} onClick={konfirmasi}>
              {hapus.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {hapus.isPending ? "Menghapus…" : "Hapus akun"}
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
