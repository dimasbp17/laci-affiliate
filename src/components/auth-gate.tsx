import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { Splash } from "@/components/splash";
import { ErrorState } from "@/components/states";
import { useAuthStatus } from "@/lib/auth";

function StatusError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm items-center px-4">
      <ErrorState error={error} onRetry={onRetry} />
    </main>
  );
}

/** Pelindung halaman setelah login: belum login → /masuk. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const status = useAuthStatus();
  if (status.isPending) return <Splash />;
  if (status.isError) return <StatusError error={status.error} onRetry={() => status.refetch()} />;
  if (!status.data.user) return <Navigate to="/masuk" replace />;
  return children;
}

// shortcut: `/` hanya mengarahkan (→ /beranda atau /masuk); diganti landing page nanti.
export function RootRedirect() {
  const status = useAuthStatus();
  if (status.isPending) return <Splash />;
  if (status.isError) return <StatusError error={status.error} onRetry={() => status.refetch()} />;
  return <Navigate to={status.data.user ? "/beranda" : "/masuk"} replace />;
}
