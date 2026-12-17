import { Link, useLocation } from "react-router";
import { cn } from "@/lib/utils";
import { BUAT_KONTEN, NAV_ITEMS } from "./nav-items";

/** Navigasi bawah HP (< md): 5 item; "Buat konten" di tengah berupa tombol bulat primary yang terangkat. */
export function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-safe md:hidden">
      <div className="mx-auto grid h-16 max-w-md grid-cols-5">
        {NAV_ITEMS.map(({ to, label, icon: Icon, aktif }) => {
          const isActive = aktif(pathname);
          return to === BUAT_KONTEN.to ? (
            <Link
              key={to}
              to={to}
              aria-current={isActive ? "page" : undefined}
              className="group flex flex-col items-center justify-end gap-1 pb-2 text-[11px] font-semibold whitespace-nowrap text-primary outline-none"
            >
              <span className="-mt-6 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 ring-4 ring-card transition-transform group-focus-visible:ring-ring group-active:translate-y-px">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              {label}
            </Link>
          ) : (
            <Link
              key={to}
              to={to}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-end gap-1 pb-2 text-[11px] font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset",
                isActive ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className={cn("size-5", isActive && "fill-primary/15")} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
