import { Navigate, useSearchParams } from "react-router";
import { Logo } from "@/components/logo";
import { Splash } from "@/components/splash";
import { ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useAuthStatus } from "@/lib/auth";

/** Kode ?error= dari worker/routes/auth.ts (callback Google). */
const ERRORS: Record<string, string> = {
  batal: "Login dibatalkan. Coba lagi kalau sudah siap.",
  kedaluwarsa: "Proses login kedaluwarsa. Ulangi masuk dengan Google.",
  izin_drive: "Laci butuh izin Google Drive untuk membuka file yang kamu pilih. Masuk lagi dan centang izin Drive.",
  gagal: "Gagal masuk dengan Google. Coba lagi.",
};

export function MasukPage() {
  const status = useAuthStatus();
  const [params] = useSearchParams();
  const error = params.get("error");

  if (status.isPending) return <Splash />;
  if (status.data?.user) return <Navigate to="/beranda" replace />;

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-8 px-4 pt-safe pb-safe">
      <title>Masuk · Laci</title>
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo size="lg" />
        <p className="text-sm text-muted-foreground">Simpan & cek konten affiliate Shopee.</p>
      </div>
      {error && <ErrorState error={ERRORS[error] ?? ERRORS.gagal} />}
      <div className="flex flex-col gap-3">
        <Button asChild size="lg" className="h-11 w-full">
          {/* Navigasi penuh (bukan fetch): server me-redirect ke Google. */}
          <a href="/api/auth/google/login">Masuk dengan Google</a>
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Laci hanya bisa membuka file Google Drive yang kamu pilih sendiri.
        </p>
      </div>
    </main>
  );
}
