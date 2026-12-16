import type { ComponentType } from "react";
import { createBrowserRouter, type RouteObject } from "react-router";
import { RequireAuth } from "@/components/auth-gate";
import { AppLayout } from "@/components/layout/app-layout";
import { Splash } from "@/components/splash";
import { MasukPage } from "@/pages/masuk";
import { NotFoundPage } from "@/pages/not-found";
import { RouteErrorPage } from "@/pages/route-error";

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
  ? [{ path: "/dev/ui", lazy: page(() => import("@/pages/dev-ui"), (m) => m.DevUiPage) }]
  : [];

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    HydrateFallback: Splash,
    children: [
      { path: "/", lazy: page(() => import("@/pages/landing"), (m) => m.LandingPage) },
      { path: "/masuk", element: <MasukPage /> },
      {
        element: (
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        ),
        children: [
          { path: "/beranda", lazy: page(() => import("@/pages/beranda"), (m) => m.BerandaPage) },
          { path: "/cek-link", lazy: page(() => import("@/pages/cek-link"), (m) => m.CekLinkPage) },
          { path: "/produk", lazy: page(() => import("@/pages/produk"), (m) => m.ProdukPage) },
          { path: "/produk/:id", lazy: page(() => import("@/pages/produk-detail"), (m) => m.ProdukDetailPage) },
          { path: "/lainnya", lazy: page(() => import("@/pages/lainnya"), (m) => m.LainnyaPage) },
        ],
      },
      ...devRoutes,
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
