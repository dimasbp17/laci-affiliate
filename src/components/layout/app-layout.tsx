import { useState } from "react";
import { Outlet, ScrollRestoration } from "react-router";
import { TopBarSlot } from "@/components/page-header";
import { AppSidebar } from "./app-sidebar";
import { BottomNav } from "./bottom-nav";

/** Kerangka halaman setelah login: sidebar kiri di desktop, navigasi bawah di HP, top bar di semua ukuran. */
export function AppLayout() {
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  return (
    <div className="flex min-h-dvh">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b bg-background pt-safe">
          <div ref={setSlot} className="mx-auto flex h-14 w-full max-w-5xl items-center gap-2 px-4 md:h-16 md:px-6" />
        </header>
        <TopBarSlot.Provider value={slot}>
          <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pt-4 pb-24 md:px-6 md:pt-6 md:pb-10">
            <Outlet />
          </main>
        </TopBarSlot.Provider>
      </div>
      <BottomNav />
      <ScrollRestoration />
    </div>
  );
}
