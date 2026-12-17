import { useEffect, type ComponentType } from "react";
import { createBrowserRouter, Outlet, redirect, useLocation, useNavigationType, type RouteObject } from "react-router";
import { RequireAuth } from "@/components/auth-gate";
import { Splash } from "@/components/splash";
import { LandingPage } from "@/pages/landing/landing";
import { NotFoundPage } from "@/pages/error/not-found";
import { RouteErrorPage } from "@/pages/error/route-error";

const RELOAD_FLAG = "laci-chunk-reload";

/**
 * Halaman di-lazy-load. Kalau file halaman lama sudah tidak ada (habis deploy versi baru), muat ulang sekali.
 */
function page<M>(load: () => Promise<M>, pick: (m: M) => ComponentType) {
  return async () => {
    try {
      const mod = await load();
      sessionStorage.removeItem(RELOAD_FLAG);
      return { Component: pick(mod) };
    } catch (err) {
      if (!sessionStorage.getItem(RELOAD_FLAG)) {
        sessionStorage.setItem(RELOAD_FLAG, "1");
        window.location.reload();
        return new Promise<never>(() => {});
      }
      throw err;
    }
  };
}

const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [{ path: "/dev/ui", lazy: page(() => import("@/pages/dev-ui/dev-ui"), (m) => m.DevUiPage) }]
  : [];

/**
 * Akar: pindah halaman (path baru) mulai dari atas. Bukan ScrollRestoration: itu ikut menangani link #seksi
 * di landing dan membatalkan scroll-nya. Perubahan hash dan tombol kembali (POP) dibiarkan ke browser.
 */
function Root() {
  const { pathname } = useLocation();
  const tipe = useNavigationType();
  useEffect(() => {
    if (tipe !== "POP") window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, tipe]);
  return <Outlet />;
}

export const router = createBrowserRouter([
  {
    Component: Root,
    errorElement: <RouteErrorPage />,
    HydrateFallback: Splash,
    children: [
      // Landing tidak lazy: halaman pertama pengunjung baru, jangan tambah satu putaran unduh sebelum hero tampil.
      { path: "/", Component: LandingPage },
      { path: "/privasi", lazy: page(() => import("@/pages/legal/legal"), (m) => m.PrivasiPage) },
      { path: "/ketentuan", lazy: page(() => import("@/pages/legal/legal"), (m) => m.KetentuanPage) },
      { path: "/masuk", lazy: page(() => import("@/pages/masuk/masuk"), (m) => m.MasukPage) },
      {
        // Layout aplikasi dimuat terpisah supaya tidak ikut ke bundle landing.
        lazy: page(
          () => import("@/components/layout/app-layout"),
          ({ AppLayout }) =>
            function AppShell() {
              return (
                <RequireAuth>
                  <AppLayout />
                </RequireAuth>
              );
            },
        ),
        children: [
          { path: "/beranda", lazy: page(() => import("@/pages/beranda/beranda"), (m) => m.BerandaPage) },
          { path: "/konten", lazy: page(() => import("@/pages/konten/konten"), (m) => m.KontenPage) },
          { path: "/konten/baru", lazy: page(() => import("@/pages/konten/konten-baru"), (m) => m.KontenBaruPage) },
          { path: "/konten/:id", lazy: page(() => import("@/pages/konten/konten-detail"), (m) => m.KontenDetailPage) },
          { path: "/cari", lazy: page(() => import("@/pages/cari-link/cari-link"), (m) => m.CariLinkPage) },
          // Rute v1: migrasi v2 mempertahankan id produk sebagai id konten, jadi bookmark detail tetap sampai.
          { path: "/produk", loader: () => redirect("/konten") },
          { path: "/produk/:id", loader: ({ params }) => redirect(`/konten/${params.id}`) },
          { path: "/cek-link", loader: ({ request }) => redirect(`/cari${new URL(request.url).search}`) },
          { path: "/pengaturan", lazy: page(() => import("@/pages/pengaturan/pengaturan"), (m) => m.PengaturanPage) },
          // Nama lama halaman Pengaturan; bookmark dan PWA yang sudah terpasang tetap sampai.
          { path: "/lainnya", loader: () => redirect("/pengaturan") },
        ],
      },
      ...devRoutes,
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
