import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { useIsDesktop } from "@/hooks/use-media-query";
import { authStatusQuery } from "@/lib/auth";
import { queryClient } from "@/lib/query-client";
import { router } from "@/router";
import "./index.css";

// Hanya di build produksi: di dev, cache service worker mengganggu HMR.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((err) => console.warn("Service worker gagal didaftarkan", err));
  });
}

// Status login dibutuhkan setiap halaman pertama (landing atau app): minta sekarang, paralel dengan render.
void queryClient.prefetchQuery(authStatusQuery);

/** Toast: atas-tengah di HP, bawah-kanan di desktop (DESIGN.md §6). */
function AppToaster() {
  return <Toaster position={useIsDesktop() ? "bottom-right" : "top-center"} closeButton />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <AppToaster />
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>,
);
