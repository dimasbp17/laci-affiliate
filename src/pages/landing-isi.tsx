import { DrawerLabel, drawerMetaClass } from "@/components/drawer-label";
import { HeatmapPosting } from "@/components/heatmap-posting";
import { IndexCard, KodeProduk } from "@/components/index-card";
import { KontenThumb } from "@/components/konten-thumb";
import { Logo } from "@/components/logo";
import {
  StatusBadge,
  StatusLabel,
  type Status,
} from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { PRODUK_CONTOH } from "@/lib/demo-cek";
import { cn } from "@/lib/utils";
import { WADAH } from "@/pages/landing-shared";
import { PLATFORM_LABEL } from "@shared/konten";
import { awalMinggu, tambahHari, toWIBDate } from "@shared/lib/date";
import { hariTeraktif, streakPosting } from "@shared/lib/statistik";
import { MAX_CEK_LINKS } from "@shared/shopee";
import { isiTemplate } from "@shared/template";
import {
  ArrowRight,
  ChevronDown,
  Download,
  FileText,
  Film,
  FolderOpen,
  HardDrive,
  KeyRound,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Link } from "react-router";

/**
 * Seksi landing = pita selebar layar dengan warna sendiri, supaya batas tiap seksi terbaca.
 * Isinya muncul bertahap saat discroll (lihat useMuncul dan [data-pita] di index.css).
 */
function Pita({
  id,
  label,
  warna,
  children,
}: {
  id?: string;
  label: string;
  warna: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={label}
      data-pita
      className={cn("scroll-mt-16", warna)}
    >
      <div
        className={cn(WADAH, "flex flex-col gap-8 py-16 md:gap-10 md:py-24")}
      >
        {children}
      </div>
    </section>
  );
}

/** Tandai isi pita (dan anak [data-stagger]) begitu masuk layar; CSS yang menganimasikan. */
function useMuncul() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.terlihat = "";
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    document
      .querySelectorAll(
        "[data-pita] > div > :not([data-stagger]), [data-pita] [data-stagger] > *",
      )
      .forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}
const contoh = <span className={drawerMetaClass}>Data contoh</span>;

/** Seksi landing di bawah hero (dimuat lazy dari landing.tsx). */
export function LandingIsi() {
  useMuncul();
  return (
    <>
      <Masalah />
      <CaraKerja />
      <Fitur />
      <DataKamu />
      <Faq />
      {/* TODO bukti sosial: tampilkan hanya testimoni/angka pengguna yang nyata dan bisa dicek. */}
      <Penutup />
    </>
  );
}

const MASALAH: [string, string][] = [
  [
    "Lupa produk mana yang sudah dibuatkan video.",
    "Produk yang sama muncul lagi di rekomendasi, dan tidak ada catatan apakah videonya pernah dibuat.",
  ],
  [
    "File tersebar di galeri, Drive, dan folder unduhan.",
    "Mencari satu video lama berarti membuka tiga tempat.",
  ],
  [
    "Tidak tahu mana yang sudah diposting, dan di akun mana.",
    "Apalagi kalau kamu pegang lebih dari satu akun.",
  ],
];

function Masalah() {
  return (
    <Pita label="masalah-label" warna="bg-card">
      <DrawerLabel nomor={1} id="masalah-label">
        Masalahnya
      </DrawerLabel>
      <div
        data-stagger
        className="grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16"
      >
        <p className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance md:text-4xl">
          Makin banyak video, makin susah mengingat mana yang sudah.
        </p>
        <ul className="flex flex-col divide-y border-y">
          {MASALAH.map(([judul, isi]) => (
            <li key={judul} className="flex flex-col gap-1 py-5">
              <h3 className="font-semibold">{judul}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {isi}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </Pita>
  );
}

/** Tile konten 9:16 statis (tanpa aksi), bentuknya sama dengan grid konten aplikasi. */
function TileContoh({
  status,
  akun,
  className,
}: {
  status: Status;
  akun: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative block aspect-9/16 overflow-hidden rounded-xl",
        className,
      )}
    >
      <KontenThumb
        kontenId={null}
        alt={`Video contoh, ${akun}`}
        fallbackIcon={Film}
        className="size-full"
      />
      <StatusBadge status={status} className="absolute top-2 left-2" />
      <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-ink/80 to-transparent px-2.5 pt-8 pb-2 text-ink-foreground">
        <span className="block truncate text-xs font-medium">{akun}</span>
      </span>
    </span>
  );
}

const LANGKAH: { judul: string; isi: string; ui: ReactNode }[] = [
  {
    judul: "Tempel link",
    isi: `Link biasa, link pendek shp.ee, atau link affiliate. Sampai ${MAX_CEK_LINKS} link sekaligus.`,
    ui: (
      <div className="flex flex-col gap-4">
        <p className="rounded-2xl bg-tint px-4 py-3 font-mono text-xs break-all text-tint-foreground">
          https://s.shopee.co.id/3fKq9xTb
        </p>
        <IndexCard tone="baru" tab={<StatusLabel status="baru" />}>
          <div className="flex flex-col gap-1">
            <KodeProduk shopId="77123" itemId="2290551" />
            <p className="text-xs text-muted-foreground">
              Belum pernah kamu buat. Isi nama dan harga, lalu simpan.
            </p>
          </div>
        </IndexCard>
      </div>
    ),
  },
  {
    judul: "Hubungkan video dari Drive",
    isi: "Upload dari HP atau laptop langsung ke folder Laci/nama produk di Drive kamu, atau pilih file yang sudah ada di sana.",
    ui: (
      <div className="flex flex-col gap-3">
        <p className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
          <FolderOpen className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Drive / Laci / {PRODUK_CONTOH.nama}</span>
        </p>
        <div className="grid max-w-80 grid-cols-2 gap-3">
          <TileContoh status="draft" akun="Belum pilih akun" />
          <TileContoh status="siap" akun="@akunkamu · Shopee Video" />
        </div>
      </div>
    ),
  },
  {
    judul: "Tandai diposting",
    isi: "Pilih akun dan tanggal posting. Konten keluar dari antrian dan masuk riwayat produk.",
    ui: (
      <div className="surface-card flex items-center gap-4 p-4">
        <KontenThumb
          kontenId={null}
          alt=""
          fallbackIcon={Film}
          className="aspect-9/16 w-14 shrink-0 rounded-lg [&_svg]:size-5"
        />
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status="siap" />
            <ArrowRight
              className="size-4 text-muted-foreground"
              aria-label="menjadi"
            />
            <StatusBadge status="diposting" />
          </div>
          <p className="truncate text-sm font-medium">
            @akunkamu · Shopee Video
          </p>
          <p className="font-mono text-[11px] text-muted-foreground">
            Diposting {PRODUK_CONTOH.tanggal}
          </p>
        </div>
      </div>
    ),
  },
];

function CaraKerja() {
  return (
    <Pita id="cara-kerja" label="cara-label" warna="bg-background">
      <DrawerLabel nomor={2} id="cara-label" action={contoh}>
        Cara kerja
      </DrawerLabel>
      <p className="font-display text-3xl leading-tight font-semibold tracking-tight md:text-4xl">
        Dari link sampai diposting.
      </p>
      <ol data-stagger className="flex flex-col">
        {LANGKAH.map((l, i) => (
          <li
            key={l.judul}
            className="relative grid gap-5 pb-14 pl-14 last:pb-0 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16 md:pl-24"
          >
            <span
              aria-hidden="true"
              className="absolute top-0 left-0 font-display text-4xl leading-none font-semibold text-primary tabular-nums md:text-6xl"
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            {i < LANGKAH.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute top-12 bottom-3 left-4 w-px bg-border md:top-18 md:left-7"
              />
            )}
            <div className="flex flex-col gap-2 md:pt-2">
              <h3 className="font-display text-xl font-semibold tracking-tight">
                <span className="sr-only">Langkah {i + 1}: </span>
                {l.judul}
              </h3>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
                {l.isi}
              </p>
            </div>
            <div className="min-w-0">{l.ui}</div>
          </li>
        ))}
      </ol>
      <div className="flex flex-col items-start gap-4 border-t pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
          Butuh langkah lengkapnya? Buku panduan membahas semua fitur, dari masuk pertama kali sampai mencatat posting.
        </p>
        <Button asChild variant="outline" className="h-11 shrink-0 px-5 md:h-11 md:px-5">
          <a href={PANDUAN} download>
            <Download aria-hidden="true" />
            Unduh buku panduan (PDF)
          </a>
        </Button>
      </div>
    </Pita>
  );
}

// Pola posting 6 minggu (Senin–Minggu) untuk heatmap contoh; tanggalnya mengikuti hari ini.
const POLA = [
  0, 1, 0, 0, 2, 1, 0, 1, 0, 0, 1, 3, 0, 0, 0, 2, 1, 0, 2, 1, 0, 1, 0, 1, 1, 3,
  0, 1, 0, 1, 2, 1, 4, 1, 1, 1, 2, 1, 2, 3, 1, 2,
];

function harianContoh() {
  const hariIni = toWIBDate();
  const harian: { tanggal: string; jumlah: number }[] = [];
  for (
    let t = tambahHari(awalMinggu(hariIni), -35), i = 0;
    t <= hariIni;
    t = tambahHari(t, 1), i++
  ) {
    harian.push({ tanggal: t, jumlah: POLA[i] ?? 0 });
  }
  return {
    harian,
    streak: streakPosting(
      new Map(harian.map((h) => [h.tanggal, h.jumlah])),
      hariIni,
    ),
    hariTeraktif: hariTeraktif(harian),
  };
}

const TEMPLATE = "{nama_produk} cuma {harga}! Cek di sini: {link}";

function Blok({
  judul,
  isi,
  className,
  children,
}: {
  judul: string;
  isi: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-5 p-5 md:p-6", className)}>
      <div className="flex flex-col gap-1.5">
        <h3 className="font-display text-lg font-semibold tracking-tight">
          {judul}
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{isi}</p>
      </div>
      {children}
    </div>
  );
}

function Fitur() {
  return (
    <Pita id="fitur" label="fitur-label" warna="bg-muted">
      <DrawerLabel nomor={3} id="fitur-label" action={contoh}>
        Fitur
      </DrawerLabel>
      {/* Ukuran blok mengikuti pentingnya fitur: cek duplikat paling lebar, antrian & kalender membawa cuplikan UI. */}
      <div data-stagger className="grid gap-4 md:grid-cols-6">
        <Blok
          judul="Cek duplikat, termasuk link pendek"
          isi="Link shp.ee dan s.shopee.co.id dibuka dulu, lalu dicocokkan lewat ID toko dan ID produk."
          className="surface-card md:col-span-4"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
            <span className="font-mono text-xs break-all text-muted-foreground">
              s.shopee.co.id/3fKq9xTb
            </span>
            <ArrowRight
              className="size-4 text-muted-foreground"
              aria-label="dibuka menjadi"
            />
            <KodeProduk
              shopId={PRODUK_CONTOH.shopId}
              itemId={PRODUK_CONTOH.itemId}
            />
            <ArrowRight
              className="size-4 text-muted-foreground"
              aria-label="hasilnya"
            />
            <StatusBadge
              status="sudah_ada"
              label={`Pernah · ${PRODUK_CONTOH.tanggal}`}
            />
          </div>
        </Blok>

        <div className="flex flex-col justify-between gap-4 rounded-2xl bg-tint p-5 text-tint-foreground md:col-span-2 md:p-6">
          <p className="font-display text-6xl leading-none font-semibold tracking-tight tabular-nums">
            {MAX_CEK_LINKS}
          </p>
          <div className="flex flex-col gap-1.5">
            <h3 className="font-display text-lg font-semibold tracking-tight">
              Link sekali tempel
            </h3>
            <p className="text-sm leading-relaxed">
              Hasilnya langsung dipisah: baru, pernah, dan tidak valid.
            </p>
          </div>
        </div>

        <Blok
          judul="Antrian posting 9:16"
          isi="Konten berstatus siap berjejer di Beranda, lengkap dengan produk dan akunnya."
          className="surface-card md:col-span-3"
        >
          <ul className="grid grid-cols-3 gap-3">
            {[
              [PRODUK_CONTOH.nama, "@akunkamu"],
              ["Hoodie Oversize Fleece", "@akunkedua"],
              ["Tumbler Stainless 900ml", "@akunkamu"],
            ].map(([nama, akun]) => (
              <li key={nama} className="flex min-w-0 flex-col gap-2">
                <KontenThumb
                  kontenId={null}
                  alt={`Video ${nama}`}
                  fallbackIcon={Film}
                  className="aspect-9/16 w-full rounded-xl"
                />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium">{nama}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {akun}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Blok>

        <Blok
          judul="Kalender konsistensi"
          isi="Heatmap 6 minggu, streak, dan hari paling aktif, supaya jadwal posting tetap jalan."
          className="surface-card md:col-span-3"
        >
          <HeatmapPosting d={harianContoh()} />
        </Blok>

        <Blok
          judul="Template caption"
          isi="Simpan template sekali. Nama produk, harga, dan link terisi dari data produk."
          className="surface-card md:col-span-4"
        >
          <div className="grid gap-3 text-sm md:grid-cols-2">
            <p className="rounded-xl bg-muted px-3 py-2.5 font-mono text-xs leading-relaxed">
              {TEMPLATE}
            </p>
            <p className="rounded-xl bg-tint px-3 py-2.5 leading-relaxed wrap-break-word text-tint-foreground">
              {isiTemplate(TEMPLATE, {
                nama: PRODUK_CONTOH.nama,
                harga: 45000,
                linkAffiliate: "https://s.shopee.co.id/3fKq9xTb",
                linkAsli: "",
              })}
            </p>
          </div>
        </Blok>

        <Blok
          judul="Beberapa akun"
          isi="Catat konten untuk tiap akun, lalu lihat di akun mana saja sebuah produk sudah diposting."
          className="border-y md:col-span-2 md:px-0"
        >
          <ul className="flex flex-wrap gap-2">
            {Object.values(PLATFORM_LABEL).map((p) => (
              <li
                key={p}
                className="rounded-full bg-card px-3 py-1 text-xs font-medium"
              >
                {p}
              </li>
            ))}
          </ul>
        </Blok>

        <div className="flex items-center gap-4 rounded-2xl bg-background p-5 md:col-span-6 md:p-6">
          <img
            src="/icon-192.png"
            alt=""
            width={56}
            height={56}
            className="size-14 shrink-0 rounded-2xl"
          />
          <div className="flex flex-col gap-1">
            <h3 className="font-display text-lg font-semibold tracking-tight">
              Pasang di layar utama HP
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Buka Laci di browser HP, lalu pilih Tambahkan ke layar utama. Laci
              terbuka seperti aplikasi, tanpa bilah browser.
            </p>
          </div>
        </div>
      </div>
    </Pita>
  );
}

const DATA: [LucideIcon, ReactNode][] = [
  [
    HardDrive,
    "Upload berjalan langsung dari browser ke Google Drive kamu, di folder Laci/nama produk.",
  ],
  [
    KeyRound,
    <>
      Laci memakai izin <code className="font-mono text-xs">drive.file</code>:
      hanya file yang kamu upload lewat Laci atau kamu pilih sendiri yang bisa
      dibuka. Isi Drive lainnya tidak terlihat.
    </>,
  ],
  [
    FileText,
    "Yang disimpan Laci hanya catatan: link produk, ID file Drive, status, akun, dan tanggal posting.",
  ],
  [
    Undo2,
    <>
      Cabut akses kapan saja di{" "}
      <a
        href="https://myaccount.google.com/permissions"
        target="_blank"
        rel="noreferrer"
        className="rounded font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        pengaturan akun Google
      </a>
      , atau hapus akun Laci dari halaman Pengaturan.
    </>,
  ],
];

function DataKamu() {
  return (
    <Pita label="data-label" warna="bg-tint text-tint-foreground">
      <DrawerLabel nomor={4} id="data-label">
        Data kamu
      </DrawerLabel>
      <div
        data-stagger
        className="grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16"
      >
        <div className="flex flex-col items-start gap-4">
          <p className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance md:text-4xl">
            Video dan foto kamu tidak diupload ke server Laci.
          </p>
          <Link
            to="/privasi"
            className="rounded text-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            Baca kebijakan privasi
          </Link>
        </div>
        <ul className="flex flex-col gap-5">
          {DATA.map(([Icon, isi], i) => (
            <li
              key={i}
              className="flex gap-3 text-sm leading-relaxed md:text-base"
            >
              <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <p>{isi}</p>
            </li>
          ))}
        </ul>
      </div>
    </Pita>
  );
}

const FAQ: [string, string][] = [
  ["Apakah Laci gratis?", "Gratis selama masa beta."],
  [
    "Apakah Laci bisa memposting otomatis ke Shopee Video atau TikTok?",
    "Tidak. Laci tidak memposting apa pun. Laci mencatat konten, menunjukkan mana yang siap diposting, dan menyimpan riwayat akun tempat kamu sudah memposting.",
  ],
  [
    "Apakah Laci bisa melihat semua isi Google Drive saya?",
    "Tidak. Izinnya drive.file, jadi Laci hanya bisa membuka file yang kamu upload lewat Laci atau kamu pilih sendiri.",
  ],
  [
    "Kalau produk saya hapus di Laci, file di Drive ikut terhapus?",
    "Tidak. Yang terhapus hanya catatannya di Laci. File tetap ada di Drive kamu.",
  ],
  [
    "Bisa dipakai di HP?",
    "Bisa, lewat browser. Tampilannya dirancang untuk layar HP dulu, dan Laci bisa dipasang di layar utama supaya terbuka seperti aplikasi.",
  ],
  [
    "Bisa untuk beberapa akun?",
    "Bisa. Tambahkan akun Shopee Video, TikTok, Instagram, atau Facebook, lalu pilih akunnya saat menandai konten diposting.",
  ],
];

function Faq() {
  return (
    <Pita id="faq" label="faq-label" warna="bg-card">
      <DrawerLabel nomor={5} id="faq-label">
        FAQ
      </DrawerLabel>
      {/* shortcut: <details name> bawaan browser, bukan Accordion shadcn (registry tidak terjangkau saat dibuat); ganti kalau butuh animasi buka-tutup. */}
      <div data-stagger className="flex max-w-3xl flex-col divide-y border-y">
        {FAQ.map(([tanya, jawab]) => (
          <details key={tanya} name="faq" className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded py-3 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
              {tanya}
              <ChevronDown
                className="size-5 shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <p className="max-w-2xl pb-5 text-sm leading-relaxed text-muted-foreground md:text-base">
              {jawab}
            </p>
          </details>
        ))}
      </div>
    </Pita>
  );
}

function Penutup() {
  return (
    <section
      aria-labelledby="penutup-judul"
      data-pita
      className="bg-ink text-ink-foreground"
    >
      <div
        className={cn(WADAH, "flex flex-col items-start gap-6 py-20 md:py-28")}
      >
        <h2
          id="penutup-judul"
          className="max-w-3xl font-display text-4xl leading-[1.05] font-semibold tracking-tight text-balance md:text-6xl"
        >
          Sebelum bikin video berikutnya, cek dulu di Laci.
        </h2>
        <Button
          asChild
          className="h-12 bg-ink-foreground px-6 text-base text-ink hover:bg-[color-mix(in_oklch,var(--ink-foreground),black_10%)] md:h-12 md:px-6"
        >
          <Link to="/masuk">Masuk</Link>
        </Button>
        <p className="text-sm text-ink-foreground/80">
          Gratis selama masa beta. Butuh akun Google.
        </p>
      </div>
    </section>
  );
}

const linkFooter =
  "inline-flex min-h-11 items-center rounded outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring";

/** PDF buku panduan, dibuat dari docs/panduan.html lewat `pnpm panduan`. */
const PANDUAN = "/panduan-laci.pdf";

const labelFooter = "font-mono text-[11px] tracking-[0.12em] uppercase";

/** Footer landing & halaman hukum: identitas + dua kelompok link berlabel laci, lalu baris hak cipta. */
export function Footer() {
  return (
    <footer className="border-t bg-background text-sm text-muted-foreground">
      <div className={cn(WADAH, "flex flex-col gap-10 pt-12 pb-8 md:flex-row md:justify-between md:gap-16")}>
        <div className="flex max-w-xs flex-col gap-3">
          <Logo className="text-foreground" />
          <p className="leading-relaxed">Catat dan cek konten affiliate Shopee. Video dan foto tetap di Google Drive kamu.</p>
        </div>
        <div className="flex gap-12 md:gap-16">
          <nav aria-labelledby="footer-informasi" className="flex flex-col gap-1">
            <h2 id="footer-informasi" className={labelFooter}>
              Informasi
            </h2>
            <Link to="/privasi" className={linkFooter}>
              Kebijakan privasi
            </Link>
            <Link to="/ketentuan" className={linkFooter}>
              Ketentuan layanan
            </Link>
            <a href={PANDUAN} download className={linkFooter}>
              Buku panduan (PDF)
            </a>
          </nav>
          <div className="flex flex-col gap-1">
            <h2 className={labelFooter}>Kontak</h2>
            <a href="mailto:dimasbp1726@gmail.com" className={linkFooter}>
              dimasbp1726@gmail.com
            </a>
          </div>
        </div>
      </div>
      <div className={cn(WADAH, "pb-safe")}>
        <div className="flex flex-col gap-1 border-t py-6 text-xs md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} Laci</p>
          <p>Laci tidak berafiliasi dengan Shopee.</p>
        </div>
      </div>
    </footer>
  );
}
