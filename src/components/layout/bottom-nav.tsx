import { NavLink } from "react-router";
import { cn } from "@/lib/utils";
import { CEK_LINK, NAV_ITEMS } from "./nav-items";

/** Navigasi bawah HP (< md) DESIGN v2 §6: 4 item; "Cek link" berupa tombol bulat primary yang terangkat. */
export function BottomNav() {
  return (
    <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-safe md:hidden">
      <div className="mx-auto grid h-16 max-w-md grid-cols-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) =>
          to === CEK_LINK.to ? (
            <NavLink
              key={to}
              to={to}
              className="group flex flex-col items-center justify-end gap-1 pb-2 text-xs font-semibold text-primary outline-none"
            >
              <span className="-mt-6 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 ring-4 ring-card transition-transform group-focus-visible:ring-ring group-active:translate-y-px">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              {label}
            </NavLink>
          ) : (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center justify-end gap-1 pb-2 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset",
                  isActive ? "text-primary" : "text-muted-foreground",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn("size-5", isActive && "fill-primary/15")} aria-hidden="true" />
                  {label}
                </>
              )}
            </NavLink>
          ),
        )}
      </div>
    </nav>
  );
}
