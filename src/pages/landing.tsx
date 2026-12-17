import { ArrowRight, Film, Link2 } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Link, Navigate } from "react-router";
import { IndexCard, KodeProduk } from "@/components/index-card";
import { KontenThumb } from "@/components/konten-thumb";
import { Logo } from "@/components/logo";
import { StatusLabel } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuthStatus } from "@/lib/auth";
import { cekContoh, PRODUK_CONTOH, TEKS_CONTOH, type HasilDemo } from "@/lib/demo-cek";
import { cn } from "@/lib/utils";
import { WADAH } from "@/pages/landing-shared";

// Seksi di bawah layar pertama dimuat terpisah supaya hero tampil secepatnya.
const isi = () => import("@/pages/landing-isi");
const LandingIsi = lazy(() => isi().then((m) => ({ default: m.LandingIsi })));
const LandingFooter = lazy(() => isi().then((m) => ({ default: m.Footer })));

/**
 * Landing di `/`. Sudah login → langsung ke beranda. Tidak menunggu status login: pengunjung baru langsung
 * melihat hero, yang sudah login dialihkan begitu status tiba.
 */
export function LandingPage() {
  const status = useAuthStatus();
  const discroll = useDiscroll();
  if (status.data?.user) return <Navigate to="/beranda" replace />;

  return (
    <div data-landing className="latar-arsip min-h-dvh bg-background text-foreground">
      <title>Laci: cek dulu sebelum bikin video produk yang sama</title>
      {/* Menempel di atas. Saat discroll: latar 90% + blur supaya isi di bawahnya tetap terasa tapi teks menu tetap AA (diukur di atas panel ink). */}
      <header
        className={cn(
          "sticky top-0 z-40 pt-safe transition-[background-color,box-shadow] duration-200",
          discroll && "bg-background/90 shadow-[0_1px_0_var(--border)] backdrop-blur-md",
        )}
      >
        <div className={`${WADAH} flex h-16 items-center justify-between gap-4`}>
          <Logo />
        <nav aria-label="Bagian halaman" className="hidden items-center gap-1 text-sm md:flex">
          {[
            ["#cara-kerja", "Cara kerja"],
            ["#fitur", "Fitur"],
            ["#faq", "FAQ"],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="rounded-lg px-3 py-2 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
            >
              {label}
            </a>
          ))}
        </nav>
        {/* Pil tint, bukan primary: tombol primary di layar ini milik hero (DESIGN §3). */}
        <Button
          asChild
          className="group/masuk rounded-full bg-tint pr-3 pl-4 text-tint-foreground ring-1 ring-primary/20 ring-inset hover:bg-[color-mix(in_oklch,var(--tint),var(--primary)_12%)] md:h-10 md:pr-3 md:pl-4"
        >
          <Link to="/masuk">
            Masuk
            <ArrowRight aria-hidden="true" className="transition-transform duration-150 group-hover/masuk:translate-x-0.5" />
          </Link>
        </Button>
        </div>
      </header>

      <main>
        {/* Hero rata tengah; tiap baris muncul bertahap saat halaman dibuka (animate-hero, --i = urutan). */}
        <section className={`${WADAH} flex flex-col items-center gap-8 pb-12 text-center md:gap-12 md:pb-20`}>
          {/* Setinggi layar dikurangi navbar: demo di bawahnya baru terlihat setelah discroll. */}
          <div className="flex min-h-[calc(100svh-4rem)] max-w-4xl flex-col items-center justify-center gap-6 py-12">
            <p className="animate-hero font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase" style={urutanHero(0)}>
              Arsip konten affiliate Shopee
            </p>
            <h1 className="font-display text-[2.5rem] leading-[1.04] font-semibold tracking-tight text-balance md:text-7xl md:leading-[1.02]">
              <span className="animate-hero inline-block" style={urutanHero(1)}>
                Pernah bikin video produk ini belum?
              </span>{" "}
              <span className="animate-hero inline-block text-primary" style={urutanHero(2)}>
                Laci tahu jawabannya.
              </span>
            </h1>
            <p className="animate-hero max-w-2xl text-base leading-relaxed text-pretty text-muted-foreground md:text-lg" style={urutanHero(3)}>
              Tempel link produk Shopee, Laci cek apakah kamu pernah membuat kontennya. Video dan fotonya tetap tersimpan di Google
              Drive kamu.
            </p>
            <div className="animate-hero flex flex-col items-center gap-2 sm:flex-row sm:gap-4" style={urutanHero(4)}>
              <Button asChild className="h-12 px-6 text-base md:h-12 md:px-6">
                <Link to="/masuk">Masuk</Link>
              </Button>
              <Button asChild variant="link" className="h-12 text-base md:h-12">
                <a href="#cara-kerja">Lihat cara kerja</a>
              </Button>
            </div>
          </div>
          <div className="animate-hero w-full text-left" style={urutanHero(5)}>
            <DemoCek />
          </div>
        </section>

        <Suspense fallback={null}>
          <LandingIsi />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <LandingFooter />
      </Suspense>
    </div>
  );
}

/** true begitu halaman digeser dari posisi paling atas. */
function useDiscroll() {
  const [discroll, setDiscroll] = useState(false);
  useEffect(() => {
    const cek = () => setDiscroll(window.scrollY > 8);
    cek();
    window.addEventListener("scroll", cek, { passive: true });
    return () => window.removeEventListener("scroll", cek);
  }, []);
  return discroll;
}

/** Urutan muncul hero: jeda 90ms per baris (lihat animate-hero di index.css). */
const urutanHero = (i: number) => ({ "--i": i }) as CSSProperties;

/** Masuk bertahap 30ms per kartu, sama dengan hasil cek di aplikasi. */
const stagger = (i: number) => ({ "--i": Math.min(i, 9) }) as CSSProperties;

/**
 * Cek link sungguhan dengan aturan baca link yang sama dengan aplikasi, terhadap satu produk contoh.
 * Jalan sendiri sekali saat terlihat, lalu bisa diedit dan dicek ulang.
 */
function DemoCek() {
  const [teks, setTeks] = useState(TEKS_CONTOH);
  const [hasil, setHasil] = useState<ReturnType<typeof cekContoh> | null>(null);
  const [putaran, setPutaran] = useState(0);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        setHasil((h) => h ?? cekContoh(TEKS_CONTOH));
        io.disconnect();
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  function cek(e: FormEvent) {
    e.preventDefault();
    setHasil(cekContoh(teks));
    setPutaran((p) => p + 1);
  }

  const daftar = Array.isArray(hasil) ? hasil : [];
  const jumlah = (s: HasilDemo["status"]) => daftar.filter((h) => h.status === s).length;

  return (
    // Desktop: kiri form cek (menempel saat hasil discroll), kanan hasilnya. Mobile: bertumpuk.
    <div className="grid min-w-0 gap-5 md:grid-cols-2 md:items-start md:gap-8">
      <form
        ref={ref}
        onSubmit={cek}
        aria-labelledby="demo-label"
        className="flex flex-col gap-4 rounded-2xl bg-tint p-4 text-tint-foreground md:sticky md:top-24 md:p-6"
      >
        <div className="flex flex-col gap-1">
          <p className="font-mono text-[11px] tracking-[0.12em] uppercase">Coba di sini · data contoh</p>
          <label id="demo-label" htmlFor="demo-teks" className="font-display text-xl leading-snug font-semibold tracking-tight">
            Tempel link Shopee, satu per baris.
          </label>
        </div>
        <Textarea
          id="demo-teks"
          rows={3}
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          spellCheck={false}
          className="min-h-24 font-mono text-xs leading-relaxed md:min-h-36 md:text-xs"
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs">Laci contoh ini berisi satu produk: {PRODUK_CONTOH.nama}.</p>
          <Button type="submit" variant="outline" disabled={!teks.trim()} className="shrink-0 sm:px-6">
            Cek
          </Button>
        </div>
      </form>

      <div aria-live="polite" className="flex min-w-0 flex-col gap-4">
        {hasil && "error" in hasil && <p className="text-sm text-status-invalid">{hasil.error}</p>}
        {daftar.length > 0 && (
          <>
            <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
              <span>
                <strong className="font-display text-xl font-semibold tabular-nums">{daftar.length}</strong> link
              </span>
              <span className="text-status-baru">
                <strong className="font-display text-xl font-semibold tabular-nums">{jumlah("baru")}</strong> baru
              </span>
              <span className="text-status-pernah">
                <strong className="font-display text-xl font-semibold tabular-nums">{jumlah("sudah_ada")}</strong> pernah
              </span>
              <span className="text-status-invalid">
                <strong className="font-display text-xl font-semibold tabular-nums">{jumlah("tidak_valid")}</strong> tidak valid
              </span>
            </p>
            <ul key={putaran} className="flex flex-col gap-4">
              {daftar.map((h, i) => (
                <li key={h.link} className="animate-masuk" style={stagger(i)}>
                  <KartuDemo h={h} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

function KartuDemo({ h }: { h: HasilDemo }) {
  const link = <p className="line-clamp-2 text-sm font-medium break-all">{h.link}</p>;
  switch (h.status) {
    case "sudah_ada":
      return (
        <IndexCard tone="pernah" tab={<StatusLabel status="sudah_ada" label={`Pernah · ${PRODUK_CONTOH.tanggal}`} />}>
          <div className="flex items-center gap-4">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="text-sm font-medium">{PRODUK_CONTOH.nama}</p>
              <KodeProduk shopId={h.shopId} itemId={h.itemId} className="text-muted-foreground" />
              <p className="text-xs text-muted-foreground">{PRODUK_CONTOH.meta}</p>
            </div>
            <ul className="flex shrink-0 gap-1.5" aria-label="Konten yang sudah ada">
              {[1, 2, 3].map((n) => (
                <li key={n}>
                  <KontenThumb kontenId={null} alt={`Video ${n}`} fallbackIcon={Film} className="aspect-9/16 w-9 rounded-lg md:w-11 [&_svg]:size-4" />
                </li>
              ))}
            </ul>
          </div>
        </IndexCard>
      );
    case "baru":
      return (
        <IndexCard tone="baru" tab={<StatusLabel status="baru" />}>
          <div className="flex flex-col gap-1">
            {link}
            <KodeProduk shopId={h.shopId} itemId={h.itemId} className="text-muted-foreground" />
            <p className="text-xs text-muted-foreground">Belum pernah kamu buat. Bisa langsung disimpan setelah masuk.</p>
          </div>
        </IndexCard>
      );
    case "pendek":
      return (
        <IndexCard
          tab={
            <>
              <Link2 className="size-3.5" aria-hidden="true" />
              Link pendek
            </>
          }
        >
          <div className="flex flex-col gap-1">
            {link}
            <p className="text-xs text-muted-foreground">Link pendek dibuka saat kamu memakai Laci, lalu dicek dengan cara yang sama.</p>
          </div>
        </IndexCard>
      );
    case "tidak_valid":
      return (
        <IndexCard tone="invalid" tab={<StatusLabel status="tidak_valid" />}>
          <div className="flex flex-col gap-2">
            {link}
            <details className="text-sm">
              <summary className="flex min-h-11 w-fit cursor-pointer items-center rounded text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring">Kenapa?</summary>
              <p className="mt-2 text-muted-foreground">{h.alasan}</p>
            </details>
          </div>
        </IndexCard>
      );
  }
}
