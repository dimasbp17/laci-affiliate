import { Link } from "react-router";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-4 px-4 text-center">
      <title>Tidak ditemukan · Laci</title>
      <LogoMark className="size-12" />
      <h1 className="text-xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="text-sm text-muted-foreground">Halaman yang kamu cari tidak ada.</p>
      <Button asChild>
        <Link to="/">Ke beranda</Link>
      </Button>
    </main>
  );
}
