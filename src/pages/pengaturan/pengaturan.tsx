import { ArrowLeftRight, Loader2, LogOut, Mail, Palette, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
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
import { useGantiAkun, useHapusAkun, useLogout, useMe } from "@/lib/auth";
import { useDashboard } from "@/lib/konten";
import { LogoMark } from "@/components/logo";
import { formatNumber } from "@shared/lib/money";

/** Profil, akun posting, template caption, tema, keluar, hapus akun. */
export function PengaturanPage() {
  const me = useMe();
  const logout = useLogout();
  const ganti = useGantiAkun();
  const sibuk = logout.isPending || ganti.isPending;
  return (
    <>
      <PageHeader title="Pengaturan" />
      <section aria-labelledby="profil-label" className="flex flex-col gap-4">
        <DrawerLabel nomor={1} id="profil-label">
          Profil
        </DrawerLabel>
        <KartuProfil nama={me.nama} email={me.email} foto={me.foto} />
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
          Sesi & bantuan
        </DrawerLabel>
        <ul className="surface-card divide-y overflow-hidden">
          <BarisSesi judul="Ganti akun Google" keterangan="Masuk dengan akun Google lain. Isi laci tiap akun terpisah.">
            <Button variant="outline" disabled={sibuk} onClick={() => ganti.mutate()}>
              {ganti.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ArrowLeftRight aria-hidden="true" />}
              Ganti akun
            </Button>
          </BarisSesi>
          <BarisSesi judul="Kirim masukan" keterangan="Ada yang error atau ide fitur? Kirim email ke laci@dimasbp.my.id.">
            <Button asChild variant="ghost">
              <a href="mailto:laci@dimasbp.my.id?subject=Masukan%20untuk%20Laci">
                <Mail aria-hidden="true" />
                Kirim
              </a>
            </Button>
          </BarisSesi>
          <BarisSesi judul="Keluar" keterangan="Tutup sesi Laci di perangkat ini.">
            <Button variant="ghost" disabled={sibuk} onClick={() => logout.mutate()}>
              <LogOut aria-hidden="true" />
              Keluar
            </Button>
          </BarisSesi>
          {import.meta.env.DEV && (
            <BarisSesi judul="Komponen UI" keterangan="Hanya tampil saat pengembangan.">
              <Button asChild variant="ghost">
                <Link to="/dev/ui">
                  <Palette aria-hidden="true" />
                  Lihat
                </Link>
              </Button>
            </BarisSesi>
          )}
        </ul>
      </section>

      <HapusAkun />
    </>
  );
}

function BarisSesi({ judul, keterangan, children }: { judul: string; keterangan: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-3 pr-3 pl-4">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm font-medium">{judul}</span>
        <span className="text-xs text-muted-foreground">{keterangan}</span>
      </div>
      <div className="shrink-0">{children}</div>
    </li>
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
          Semua konten (beserta catatan file, link produk, dan posting), akun, dan template kamu di Laci dihapus, dan izin Google dicabut. File di Google Drive tetap aman.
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

/** Profil di panel tint: identitas + tiga angka isi laci. Logomark besar samar di sudut sebagai motif Laci. */
function KartuProfil({ nama, email, foto }: { nama: string; email: string; foto: string | null }) {
  const d = useDashboard().data;
  const angka = [
    { nilai: d?.jumlahKonten, label: "konten" },
    { nilai: d?.konten.diposting, label: "diposting" },
    { nilai: d?.streak, label: "hari streak" },
  ];
  return (
    <div className="relative overflow-hidden rounded-2xl bg-tint p-5 text-tint-foreground md:p-6">
      <LogoMark className="pointer-events-none absolute -right-8 -bottom-10 size-44 opacity-[0.07] md:size-52" />
      <div className="relative flex items-center gap-4">
        <Avatar nama={nama} foto={foto} className="size-14 text-lg ring-4 ring-card md:size-16" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="truncate font-display text-xl font-semibold tracking-tight md:text-2xl">{nama}</p>
          <p className="truncate font-mono text-xs text-tint-foreground/80">{email}</p>
        </div>
      </div>
      <dl className="relative mt-5 grid grid-cols-3 divide-x divide-primary/15 border-t border-primary/15 pt-4">
        {angka.map((a) => (
          // dt dulu di DOM (urutan dl yang benar), angka tampil di atas lewat flex-col-reverse.
          <div key={a.label} className="flex flex-col-reverse gap-0.5 px-3 first:pl-0">
            <dt className="text-xs text-tint-foreground/80">{a.label}</dt>
            <dd className="font-display text-2xl font-semibold tabular-nums md:text-3xl">{a.nilai === undefined ? "–" : formatNumber(a.nilai)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

