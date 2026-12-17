import { useState } from "react";
import { Outlet, ScrollRestoration } from "react-router";
import { TopBarSlot } from "@/components/page-header";
import { AppSidebar } from "./app-sidebar";
import { BottomNav } from "./bottom-nav";

/** Kerangka setelah login: sidebar kiri (desktop), navigasi bawah (HP). Judul & isi memakai container yang sama. */
export function AppLayout() {
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  return (
    <div className="flex min-h-dvh bg-background">
      {/* Cadangan untuk X-Robots-Tag di public/_headers: halaman aplikasi tidak diindeks. */}
      <meta name="robots" content="noindex, nofollow" />
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 bg-background pt-safe">
          <div ref={setSlot} className="mx-auto flex min-h-14 w-full max-w-6xl items-center gap-2 px-4 py-2 md:min-h-20 md:px-8 md:pt-4" />
        </header>
        <TopBarSlot.Provider value={slot}>
          <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pt-2 pb-32 md:gap-10 md:px-8 md:pt-2 md:pb-12">
            <Outlet />
          </main>
        </TopBarSlot.Provider>
      </div>
      <BottomNav />
      <ScrollRestoration />
    </div>
  );
}
