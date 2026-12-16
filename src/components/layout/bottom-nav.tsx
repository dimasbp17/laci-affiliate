import { NavLink } from "react-router";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-items";

/** Navigasi bawah HP (< md): 4 item ikon + label, 64px + safe-area. */
export function BottomNav() {
  return (
    <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-40 border-t bg-background pb-safe md:hidden">
      <div className="mx-auto grid h-16 max-w-md grid-cols-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center justify-center gap-1 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset",
                isActive ? "text-primary" : "text-muted-foreground",
              )
            }
          >
            <Icon className="size-5" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
