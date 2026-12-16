import { LogOut, Palette } from "lucide-react";
import { AkunSection } from "@/components/akun-section";
import { Link } from "react-router";
import { Avatar } from "@/components/layout/app-sidebar";
import { PageHeader } from "@/components/page-header";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { useLogout, useMe } from "@/lib/auth";

/** Profil, akun posting, tema, keluar. Template caption ditambah di fase berikutnya. */
export function LainnyaPage() {
  const me = useMe();
  const logout = useLogout();
  return (
    <>
      <PageHeader title="Lainnya" />
      <section className="flex items-center gap-4 rounded-xl border p-4">
        <Avatar nama={me.nama} foto={me.foto} className="size-12" />
        <div className="flex min-w-0 flex-col">
          <h2 className="truncate text-base font-semibold">{me.nama}</h2>
          <p className="truncate text-xs text-muted-foreground">{me.email}</p>
        </div>
      </section>

      <AkunSection />

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Tampilan</h2>
        <ThemeToggle />
      </section>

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
    </>
  );
}
