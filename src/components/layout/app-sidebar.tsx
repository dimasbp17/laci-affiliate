import { Link, NavLink } from "react-router";
import { Logo } from "@/components/logo";
import { useMe } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-items";

/** Sidebar desktop (≥ md): navigasi + profil di bawah. */
export function AppSidebar() {
  const me = useMe();
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 border-r border-sidebar-border bg-sidebar p-4 text-sidebar-foreground md:flex">
      {/* Setinggi top bar (h-16) supaya garis bawahnya sejajar. */}
      <div className="-mx-4 -mt-4 flex h-16 shrink-0 items-center border-b border-sidebar-border px-4">
        <Link to="/beranda" className="rounded-lg px-2 py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring">
          <Logo />
        </Link>
      </div>
      <nav aria-label="Menu utama" className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                "flex h-10 items-center gap-3 rounded-lg px-3 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring",
                isActive
                  ? "bg-sidebar-accent font-semibold text-primary"
                  : "font-medium text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground",
              )
            }
          >
            <Icon className="size-5" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
      <Link
        to="/lainnya"
        className="flex items-center gap-3 rounded-lg p-2 outline-none hover:bg-sidebar-accent focus-visible:ring-3 focus-visible:ring-ring"
      >
        <Avatar nama={me.nama} foto={me.foto} />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium">{me.nama}</span>
          <span className="truncate text-xs text-muted-foreground">{me.email}</span>
        </span>
      </Link>
    </aside>
  );
}

export function Avatar({ nama, foto, className }: { nama: string; foto: string | null; className?: string }) {
  if (foto) {
    // no-referrer: foto profil Google kadang menolak permintaan dengan referrer.
    return <img src={foto} alt="" referrerPolicy="no-referrer" className={cn("size-9 shrink-0 rounded-full", className)} />;
  }
  return (
    <span
      aria-hidden="true"
      className={cn("flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground", className)}
    >
      {nama.charAt(0).toUpperCase()}
    </span>
  );
}
