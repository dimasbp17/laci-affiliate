import { Link, useLocation } from "react-router";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-items";

/** Navigasi bawah HP (< md): 4 item sejajar. */
export function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-safe md:hidden">
      <div className="mx-auto grid h-16 max-w-md grid-cols-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon, aktif }) => {
          const isActive = aktif(pathname);
          return (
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
