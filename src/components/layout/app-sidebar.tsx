import { Link2 } from "lucide-react";
import { Link, NavLink } from "react-router";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { useMe } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { CEK_LINK, NAV_ITEMS } from "./nav-items";

/** Sidebar desktop (≥ md) DESIGN v2 §6: logo, tombol utama "Cek link", navigasi, profil di bawah. */
export function AppSidebar() {
  const me = useMe();
  return (
    <aside className="sticky top-0 hidden h-dvh w-62 shrink-0 flex-col gap-6 bg-background px-4 pt-6 pb-4 md:flex">
      <Link to="/beranda" className="w-fit rounded-xl px-2 py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring">
        <Logo />
      </Link>
      <Button asChild className="w-full justify-start">
        <Link to={CEK_LINK.to}>
          <Link2 aria-hidden="true" />
          {CEK_LINK.label}
        </Link>
      </Button>
      <nav aria-label="Menu utama" className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.filter((n) => n.to !== CEK_LINK.to).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                "group flex h-10 items-center gap-3 rounded-xl px-3 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring",
                isActive ? "bg-tint font-semibold text-tint-foreground" : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={cn("size-5", isActive && "fill-primary/15 text-primary")} aria-hidden="true" />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <Link to="/lainnya" className="flex items-center gap-3 rounded-xl p-2 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring">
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
