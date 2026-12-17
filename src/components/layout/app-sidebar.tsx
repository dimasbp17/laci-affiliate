import { Link, useLocation } from "react-router";
import { Logo } from "@/components/logo";
import { useMe } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-items";

/** Sidebar desktop (≥ md) DESIGN v2 §6: logo, navigasi, profil di bawah. */
export function AppSidebar() {
  const me = useMe();
  const { pathname } = useLocation();
  return (
    <aside className="sticky top-0 hidden h-dvh w-62 shrink-0 flex-col gap-6 bg-background px-4 pt-6 pb-4 md:flex">
      <Link to="/beranda" className="w-fit rounded-xl px-2 py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring">
        <Logo />
      </Link>
      <nav aria-label="Menu utama" className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon, aktif }) => {
          const isActive = aktif(pathname);
          return (
            <Link
              key={to}
              to={to}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group flex h-10 items-center gap-3 rounded-xl px-3 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring",
                isActive ? "bg-tint font-semibold text-tint-foreground" : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className={cn("size-5", isActive && "fill-primary/15 text-primary")} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>
      <Link to="/pengaturan" className="flex items-center gap-3 rounded-xl p-2 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring">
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
