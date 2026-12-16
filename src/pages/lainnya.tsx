import { LogOut, Palette } from "lucide-react";
import { AkunSection } from "@/components/akun-section";
import { TemplateSection } from "@/components/template-section";
import { Link } from "react-router";
import { Avatar } from "@/components/layout/app-sidebar";
import { DrawerLabel } from "@/components/drawer-label";
import { PageHeader } from "@/components/page-header";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { useLogout, useMe } from "@/lib/auth";

/** Profil, akun posting, template caption, tema, keluar. */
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
    </>
  );
}
