import { ArrowRight, Film, Link2 } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Link, Navigate } from "react-router";
import { drawerMetaClass } from "@/components/drawer-label";
import { IndexCard, KodeProduk } from "@/components/index-card";
import { TagChip } from "@/components/konten-daftar";
import { KontenThumb } from "@/components/konten-thumb";
import { Logo } from "@/components/logo";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuthStatus } from "@/lib/auth";
import { KONTEN_CONTOH, kunciLink, PRODUK_DIPAKAI, tempelContoh, TEKS_CONTOH, type LinkDemo } from "@/lib/demo-link";
import { cn } from "@/lib/utils";
import { WADAH } from "@/pages/landing/landing-shared";

// Seksi di bawah layar pertama dimuat terpisah supaya hero tampil secepatnya.
const isi = () => import("@/pages/landing/landing-isi");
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
      <title>Laci: arsip video affiliate Shopee di Google Drive kamu</title>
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
                Semua video affiliate kamu,
              </span>{" "}
              <span className="animate-hero inline-block text-primary" style={urutanHero(2)}>
                rapi di satu laci.
              </span>
            </h1>
            <p className="animate-hero max-w-2xl text-base leading-relaxed text-pretty text-muted-foreground md:text-lg" style={urutanHero(3)}>
              Simpan file video di Google Drive kamu, tempel link produk yang dipakai, dan catat di akun mana videonya sudah
              diposting.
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
            <DemoLink />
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

/** Masuk bertahap 30ms per baris, sama dengan daftar di aplikasi. */
const stagger = (i: number) => ({ "--i": Math.min(i, 9) }) as CSSProperties;

type TidakValid = { link: string; alasan: string };

/**
 * Bagian "Link produk" di detail konten, versi contoh: aturan baca link sama dengan aplikasi, terhadap satu
 * laci contoh. Jalan sendiri sekali saat terlihat; link tidak valid tertinggal di kotak, seperti di aplikasi.
 */
function DemoLink() {
  const [teks, setTeks] = useState(TEKS_CONTOH);
  const [link, setLink] = useState<LinkDemo[]>([]);
  const [tidakValid, setTidakValid] = useState<TidakValid[]>([]);
  const [pesan, setPesan] = useState("");
  const ref = useRef<HTMLFormElement>(null);

  function tempel(isi: string, ada: LinkDemo[]) {
    const h = tempelContoh(isi, new Set(ada.map(kunciLink)));
    if ("error" in h) return setPesan(h.error);
    setLink([...ada, ...h.link]);
    setTidakValid(h.tidakValid);
    setTeks(h.tidakValid.map((x) => x.link).join("\n"));
    setPesan(
      [h.link.length && `${h.link.length} link ditambahkan`, h.dilewati && `${h.dilewati} sudah ada`, h.tidakValid.length && `${h.tidakValid.length} tidak valid`]
        .filter(Boolean)
        .join(" · "),
    );
  }

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        tempel(TEKS_CONTOH, []);
        io.disconnect();
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    tempel(teks, link);
  }

  return (
    // Desktop: kiri kotak tempel (menempel saat discroll), kanan konten contoh. Mobile: bertumpuk.
    <div className="grid min-w-0 gap-5 md:grid-cols-2 md:items-start md:gap-8">
      <form
        ref={ref}
        onSubmit={submit}
        aria-labelledby="demo-label"
        className="flex min-w-0 flex-col gap-4 rounded-2xl bg-tint p-4 text-tint-foreground md:sticky md:top-24 md:p-6"
      >
        <div className="flex flex-col gap-1">
          <p className="font-mono text-[11px] tracking-[0.12em] uppercase">Coba di sini · data contoh</p>
          <label id="demo-label" htmlFor="demo-teks" className="font-display text-xl leading-snug font-semibold tracking-tight">
            Tempel link produk yang kamu pakai di video ini.
          </label>
        </div>
        <Textarea
          id="demo-teks"
          rows={3}
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          spellCheck={false}
          placeholder={"https://s.shopee.co.id/…\nhttps://shopee.co.id/…"}
          className="min-h-24 font-mono text-xs leading-relaxed md:min-h-36 md:text-xs"
        />
        {tidakValid.length > 0 && (
          <ul className="flex flex-col gap-1 rounded-lg bg-status-invalid-soft p-3 text-xs text-status-invalid">
            {tidakValid.map((x) => (
              <li key={x.link} className="break-all">
                {x.link}: {x.alasan}
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs">Satu link per baris. Di laci contoh ini, kaos polosnya sudah ada di 2 video lain.</p>
          <Button type="submit" variant="outline" disabled={!teks.trim()} className="shrink-0 sm:px-6">
            Tempel link
          </Button>
        </div>
      </form>

      <div className="flex min-w-0 flex-col gap-4">
        <IndexCard tab="Dibuat hari ini">
          <div className="flex items-center gap-4">
            <KontenThumb fileId={null} alt="Video contoh" fallbackIcon={Film} className="aspect-9/16 w-14 shrink-0 rounded-lg [&_svg]:size-5" />
            <div className="flex min-w-0 flex-col gap-2">
              <p className="font-display text-lg leading-snug font-semibold tracking-tight">{KONTEN_CONTOH.judul}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge status="draft" />
                {KONTEN_CONTOH.tag.map((t) => (
                  <TagChip key={t} nama={t} />
                ))}
              </div>
            </div>
          </div>
        </IndexCard>
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold">Link produk</p>
          <p aria-live="polite" className={drawerMetaClass}>
            {pesan}
          </p>
        </div>
        {link.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada link. Tempel di kotak sebelah.</p>
        ) : (
          <ul className="surface-card divide-y">
            {link.map((l, i) => (
              <li key={kunciLink(l)} className="animate-masuk flex flex-col gap-0.5 p-3 md:px-4" style={stagger(i)}>
                <span className="truncate text-sm text-primary">{l.link}</span>
                <BarisLink l={l} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function BarisLink({ l }: { l: LinkDemo }) {
  if (l.status === "pendek")
    return (
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link2 className="size-3.5 shrink-0" aria-hidden="true" />
        Link pendek dibuka saat kamu memakai Laci.
      </span>
    );
  return (
    <>
      <KodeProduk shopId={l.shopId} itemId={l.itemId} className="text-muted-foreground" />
      {l.status === "dipakai" ? (
        <span className="text-xs text-status-pernah">
          Juga dipakai di {PRODUK_DIPAKAI.video.length} video lain: {PRODUK_DIPAKAI.video.join(", ")}
        </span>
      ) : (
        <span className="text-xs text-muted-foreground">Belum ada di video lain.</span>
      )}
    </>
  );
}
