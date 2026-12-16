import { Link, useRouteError } from "react-router";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";

/** Error tak terduga saat merender halaman. */
export function RouteErrorPage() {
  const error = useRouteError();
  if (error) console.error(error);
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-4 px-4 text-center">
      <LogoMark className="size-12" />
      <h1 className="text-xl font-semibold">Ada yang tidak beres</h1>
      <p className="text-sm text-muted-foreground">Coba muat ulang halaman. Data yang sudah tersimpan tetap aman.</p>
      <div className="flex gap-3">
        <Button variant="outline" onClick={() => window.location.reload()}>
          Muat ulang
        </Button>
        <Button asChild>
          <Link to="/">Ke beranda</Link>
        </Button>
      </div>
    </main>
  );
}
