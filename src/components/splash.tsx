import { LogoMark } from "@/components/logo";

/** Layar tunggu saat memeriksa sesi. */
export function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center" role="status" aria-label="Memuat">
      <LogoMark className="size-14 animate-pulse" />
    </div>
  );
}
