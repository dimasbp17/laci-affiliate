import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import { Logo } from "@/components/logo";
import { Splash } from "@/components/splash";
import { StatusBadge, type Status } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { useAuthStatus } from "@/lib/auth";
import { cn } from "@/lib/utils";

const LOGIN = "/api/auth/google/login";

/** Landing di `/`. Sudah login → langsung ke beranda. */
export function LandingPage() {
  const status = useAuthStatus();
  if (status.isPending) return <Splash />;
  if (status.data?.user) return <Navigate to="/beranda" replace />;

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <title>Laci · Cek konten affiliate Shopee</title>
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 pt-safe md:px-6">
        <div className="flex h-16 items-center">
          <Logo />
        </div>
        <Button asChild variant="ghost">
          <a href={LOGIN}>Masuk</a>
        </Button>
      </header>

      <main>
        <section className="mx-auto grid max-w-5xl items-center gap-12 px-4 pt-8 pb-16 md:grid-cols-[1.05fr_1fr] md:gap-16 md:px-6 md:pt-16 md:pb-24">
          <div className="flex flex-col gap-6">
            <h1 className="text-[2.6rem] leading-[1.02] font-extrabold tracking-[-0.035em] text-balance md:text-[4.2rem]">
              Pernah bikin konten produk ini?
            </h1>
            <p className="max-w-[34rem] text-base leading-relaxed text-muted-foreground md:text-lg">
              Tempel link Shopee, Laci langsung menjawab: sudah pernah atau belum, berapa kontennya, dan akun mana yang
              memostingnya. Video dan fotonya tetap tersimpan di Google Drive kamu.
            </p>
            <Button asChild size="lg" className="h-12 px-6 text-base sm:self-start">
              <a href={LOGIN}>Masuk dengan Google</a>
            </Button>
          </div>
          <LaciDemo />
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-20 md:px-6 md:pb-28">
          <h2 className="max-w-xl text-2xl font-bold tracking-tight text-balance md:text-3xl">
            Dari link sampai diposting, semuanya di satu laci
          </h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-4 md:gap-6">
            {LANGKAH.map(([judul, isi], i) => (
              <li key={judul} className="flex flex-col gap-2 border-l-2 border-primary/25 pl-4 md:border-t-2 md:border-l-0 md:pt-5 md:pl-0">
                <span className="text-sm font-bold text-primary tabular-nums">{i + 1}</span>
                <h3 className="font-semibold">{judul}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{isi}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-[color-mix(in_oklch,var(--primary)_7%,var(--background))]">
          <div className="mx-auto grid max-w-5xl gap-10 px-4 py-16 md:grid-cols-[1fr_1.2fr] md:gap-16 md:px-6 md:py-24">
            <div className="flex flex-col gap-4">
              <h2 className="text-2xl font-bold tracking-tight text-balance md:text-3xl">File kamu tetap di Google Drive kamu</h2>
              <p className="leading-relaxed text-muted-foreground">
                Laci tidak menyimpan video atau foto. Yang dicatat hanya letak filenya di Drive, jadi kamu tetap pemilik
                penuh kontenmu.
              </p>
            </div>
            <dl className="flex flex-col divide-y divide-primary/15 border-y border-primary/15">
              {FAKTA.map(([dt, dd]) => (
                <div key={dt} className="grid gap-1 py-5 md:grid-cols-[11rem_1fr] md:gap-6">
                  <dt className="font-semibold">{dt}</dt>
                  <dd className="text-sm leading-relaxed text-muted-foreground md:text-base">{dd}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto flex max-w-5xl flex-col items-start gap-6 px-4 py-20 md:px-6 md:py-28">
          <h2 className="max-w-2xl text-3xl font-extrabold tracking-[-0.03em] text-balance md:text-5xl">
            Cek link pertamamu sekarang
          </h2>
          <Button asChild size="lg" className="h-12 px-6 text-base">
            <a href={LOGIN}>Masuk dengan Google</a>
          </Button>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-8 pb-safe text-sm text-muted-foreground md:flex-row md:items-center md:justify-between md:px-6">
          <Logo className="text-foreground" />
          <p>Untuk kreator affiliate Shopee. Tidak berafiliasi dengan Shopee.</p>
        </div>
      </footer>
    </div>
  );
}

const LANGKAH: [string, string][] = [
  ["Tempel link", "Satu atau puluhan link Shopee sekaligus, termasuk link pendek dan link affiliate."],
  ["Simpan produk", "Nama, harga, kategori, dan link affiliate tercatat rapi."],
  ["Hubungkan konten", "Upload video atau foto ke Drive lewat Laci, atau pilih yang sudah ada di Drive."],
  ["Tandai diposting", "Catat akun, platform, dan tanggalnya. Lain kali, Laci yang ingat."],
];

const FAKTA: [string, string][] = [
  ["Yang dicatat Laci", "Link produk, catatanmu, status konten, dan ID file di Google Drive."],
  ["Yang tidak disimpan", "Video dan foto kamu. Upload langsung dari HP ke Drive, tidak lewat server Laci."],
  ["Izin Google Drive", "Hanya file yang kamu pilih atau upload lewat Laci. Folder dan file lain tidak bisa dibuka."],
];

const CONTOH: { status: Status; label?: string; judul: string; detail: string; link: string }[] = [
  {
    status: "sudah_ada",
    label: "Pernah · 12 Des",
    judul: "Kaos Polos Cotton Combed 30s",
    detail: "3 konten · terakhir di @tokorina.id",
    link: "shopee.co.id/Kaos-Polos-Cotton-Combed-30s-i.4021…",
  },
  { status: "baru", judul: "Hoodie Oversize Fleece Unisex", detail: "Belum pernah dibuatkan konten", link: "s.shopee.co.id/3fKq9xTb" },
  { status: "tidak_valid", judul: "tokopedia.com/toko/sepatu-…", detail: "Bukan link Shopee Indonesia.", link: "tokopedia.com/toko/sepatu-…" },
];

/**
 * Laci sungguhan: muka laci berisi link yang ditempel, pegangannya tombol "Cek link".
 * Terbuka sendiri sekali setelah halaman dimuat (satu-satunya gerakan otomatis), lalu bisa ditutup/dibuka.
 * Data contoh, tanpa panggilan API.
 */
function LaciDemo() {
  const [buka, setBuka] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setBuka(true), 700);
    return () => clearTimeout(t);
  }, []);
  return (
    <figure className="flex flex-col gap-3">
      <div className="relative z-10 flex flex-col items-center gap-5 rounded-2xl bg-primary px-5 pt-5 pb-6 text-primary-foreground shadow-[0_1px_0_0_color-mix(in_oklch,var(--primary)_60%,black)]">
        <span className="rounded-md border-2 border-primary-foreground/50 px-3 py-0.5 text-xs font-semibold">
          {CONTOH.length} link ditempel
        </span>
        <ul className="w-full rounded-lg bg-primary-foreground/10 px-3 py-2.5 text-sm">
          {CONTOH.map((c) => (
            <li key={c.link} className="truncate py-0.5 opacity-90">
              {c.link}
            </li>
          ))}
        </ul>
        <button
          type="button"
          aria-expanded={buka}
          aria-controls="laci-hasil"
          onClick={() => setBuka((b) => !b)}
          className="h-11 min-w-40 rounded-full bg-primary-foreground px-8 text-sm font-semibold text-primary outline-none transition-transform focus-visible:ring-3 focus-visible:ring-primary-foreground/60 focus-visible:ring-offset-2 focus-visible:ring-offset-primary active:translate-y-px"
        >
          {buka ? "Tutup laci" : "Cek link"}
        </button>
      </div>

      <div
        id="laci-hasil"
        aria-hidden={!buka}
        className={cn(
          "-mt-6 mx-3 grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
          buka ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden">
          <ul className="flex flex-col divide-y rounded-b-xl border border-t-0 bg-background px-4 pt-8 pb-2 shadow-[inset_0_10px_10px_-10px_rgb(0_0_0/0.25)]">
            {CONTOH.map((c) => (
              <li key={c.link} className="flex flex-col gap-1.5 py-3">
                <StatusBadge status={c.status} label={c.label} />
                <span className="truncate text-sm font-medium">{c.judul}</span>
                <span className="text-xs text-muted-foreground">{c.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <figcaption className="text-center text-xs text-muted-foreground">
        {buka ? "Data contoh, bukan data asli." : "Data contoh. Tekan Cek link untuk membuka laci."}
      </figcaption>
    </figure>
  );
}
