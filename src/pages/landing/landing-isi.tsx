import { DrawerLabel, drawerMetaClass } from "@/components/drawer-label";
import { HeatmapPosting } from "@/components/heatmap-posting";
import { KodeProduk } from "@/components/index-card";
import { KontenThumb } from "@/components/konten-thumb";
import { Logo } from "@/components/logo";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { KONTEN_CONTOH, PRODUK_DIPAKAI } from "@/lib/demo-link";
import { cn } from "@/lib/utils";
import { WADAH } from "@/pages/landing/landing-shared";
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
    "Video affiliate tersebar di mana-mana.",
    "Galeri HP, Drive, folder unduhan. Mencari satu video lama berarti membuka tiga tempat.",
  ],
  [
    "Satu video, banyak link produk dari toko berbeda.",
    "Link yang kamu pasang di Shopee Video tidak tercatat di mana pun. Produk yang sama bisa terpakai lagi tanpa kamu sadari.",
  ],
  [
    "Tidak tahu mana yang sudah diposting, dan di akun mana.",
    "Apalagi kalau satu video kamu posting di lebih dari satu akun.",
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
          Makin banyak video, makin berantakan file dan catatannya.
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

/** Thumbnail video 9:16 statis (tanpa aksi), bentuknya sama dengan grid file aplikasi. */
function TileContoh({ alt, className }: { alt: string; className?: string }) {
  return (
    <KontenThumb
      fileId={null}
      alt={alt}
      fallbackIcon={Film}
      className={cn("aspect-9/16 w-full rounded-xl", className)}
    />
  );
}

const FOLDER_CONTOH = `Laci / ${toWIBDate().slice(0, 7)} ${KONTEN_CONTOH.judul}`;

const LANGKAH: { judul: string; isi: string; ui: ReactNode }[] = [
  {
    judul: "Buat konten",
    isi: "Satu konten untuk satu video. Cukup judul dan tag; Laci membuatkan foldernya sendiri di Google Drive kamu.",
    ui: (
      <div className="flex flex-col gap-3">
        <p className="rounded-2xl bg-tint px-4 py-3 font-display text-lg font-semibold tracking-tight text-tint-foreground">
          {KONTEN_CONTOH.judul}
        </p>
        <p className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
          <FolderOpen className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Drive / {FOLDER_CONTOH}</span>
        </p>
      </div>
    ),
  },
  {
    judul: "Simpan videonya",
    isi: "Upload dari HP atau laptop langsung ke Drive, atau pilih file yang sudah ada di sana.",
    ui: (
      <div className="grid max-w-96 grid-cols-3 gap-3">
        <TileContoh alt="Contoh video 1" />
        <TileContoh alt="Contoh video 2" />
        <TileContoh alt="Contoh foto" />
      </div>
    ),
  },
  {
    judul: "Tempel link produk",
    isi: "Semua link yang kamu pasang di video, dari toko mana pun, sekaligus. Laci memberi tahu kalau produknya sudah ada di video lain.",
    ui: (
      <ul className="surface-card divide-y">
        <li className="flex flex-col gap-0.5 p-3 md:px-4">
          <KodeProduk shopId={PRODUK_DIPAKAI.shopId} itemId={PRODUK_DIPAKAI.itemId} />
          <span className="text-xs text-status-pernah">
            Juga dipakai di {PRODUK_DIPAKAI.video.length} video lain
          </span>
        </li>
        <li className="flex flex-col gap-0.5 p-3 md:px-4">
          <KodeProduk shopId="77123" itemId="2290551" />
          <span className="text-xs text-muted-foreground">Belum ada di video lain.</span>
        </li>
      </ul>
    ),
  },
  {
    judul: "Tandai diposting",
    isi: "Pilih akun dan tanggal. Diposting lagi di akun lain? Catat sekali lagi.",
    ui: (
      <div className="surface-card flex items-center gap-4 p-4">
        <KontenThumb
          fileId={null}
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
          <ul className="flex flex-col font-mono text-[11px] text-muted-foreground">
            <li className="truncate">@akunkamu · Shopee Video · 3 Des</li>
            <li className="truncate">@akunkedua · TikTok · 4 Des</li>
          </ul>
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
        Dari ide sampai diposting.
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
          Butuh langkah lengkapnya? Buku panduan membahas semua fitur, dari membuat konten pertama sampai mencatat posting.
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

const TEMPLATE = "{judul}! Cek di sini:\n{daftar_link}\n{tag}";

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
    <div className={cn("flex min-w-0 flex-col gap-5 p-5 md:p-6", className)}>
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
      {/* Ukuran blok mengikuti pentingnya fitur: cari link paling lebar, antrian & kalender membawa cuplikan UI. */}
      <div data-stagger className="grid gap-4 md:grid-cols-6">
        <Blok
          judul="Cari link: produk ini pernah dipakai di video mana?"
          isi="Tempel link, termasuk link pendek shp.ee dan link affiliate. Laci mencocokkan ID toko dan ID produk dengan semua link di kontenmu."
          className="surface-card md:col-span-4"
        >
          <div className="flex flex-col gap-3 text-sm">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="font-mono text-xs break-all text-muted-foreground">
                s.shopee.co.id/3fKq9xTb
              </span>
              <ArrowRight
                className="size-4 text-muted-foreground"
                aria-label="dibuka menjadi"
              />
              <KodeProduk
                shopId={PRODUK_DIPAKAI.shopId}
                itemId={PRODUK_DIPAKAI.itemId}
              />
            </div>
            <ul className="flex flex-col divide-y border-y">
              {PRODUK_DIPAKAI.video.map((v) => (
                <li key={v} className="flex items-center gap-2 py-2">
                  <Film className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="truncate">{v}</span>
                </li>
              ))}
            </ul>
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
              Di konten maupun di Cari link. Link yang sama tidak dicatat dua kali.
            </p>
          </div>
        </div>

        <Blok
          judul="Antrian posting 9:16"
          isi="Konten berstatus siap berjejer di Beranda, tinggal diunggah."
          className="surface-card md:col-span-3"
        >
          <ul className="grid grid-cols-3 gap-3">
            {[
              [KONTEN_CONTOH.judul, "#kaos #ootd"],
              ["Hoodie oversize buat hujan", "#hoodie"],
              ["Tumbler 900ml seharian dingin", "#dapur"],
            ].map(([nama, tag]) => (
              <li key={nama} className="flex min-w-0 flex-col gap-2">
                <KontenThumb
                  fileId={null}
                  alt={`Video ${nama}`}
                  fallbackIcon={Film}
                  className="aspect-9/16 w-full rounded-xl"
                />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium">{nama}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {tag}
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
          isi="Simpan template sekali. Judul, tag, dan link produk terisi dari data konten."
          className="surface-card md:col-span-4"
        >
          <div className="grid gap-3 text-sm md:grid-cols-2">
            <p className="rounded-xl bg-muted px-3 py-2.5 font-mono text-xs leading-relaxed whitespace-pre-line">
              {TEMPLATE}
            </p>
            <p className="rounded-xl bg-tint px-3 py-2.5 leading-relaxed wrap-break-word whitespace-pre-line text-tint-foreground">
              {isiTemplate(TEMPLATE, { ...KONTEN_CONTOH, link: ["https://s.shopee.co.id/3fKq9xTb", "https://s.shopee.co.id/8Lm2pQra"] })}
            </p>
          </div>
        </Blok>

        <Blok
          judul="Beberapa akun"
          isi="Satu video boleh diposting di beberapa akun. Tiap posting dicatat dengan akun dan tanggalnya."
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
    "Upload berjalan langsung dari browser ke Google Drive kamu, satu folder per video di dalam folder Laci.",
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
    "Yang disimpan Laci hanya catatan: judul, tag, caption, link produk, ID file Drive, dan catatan posting.",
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
    "Tidak. Laci tidak memposting apa pun. Laci menyimpan file dan catatan tiap video, menunjukkan mana yang siap diposting, dan mencatat di akun mana saja video itu sudah diposting.",
  ],
  [
    "Apakah Laci bisa melihat semua isi Google Drive saya?",
    "Tidak. Izinnya drive.file, jadi Laci hanya bisa membuka file yang kamu upload lewat Laci atau kamu pilih sendiri.",
  ],
  [
    "Kalau konten saya hapus di Laci, file di Drive ikut terhapus?",
    "Tidak, kecuali kamu memilihnya. Secara bawaan yang terhapus hanya catatannya di Laci. Kalau kamu centang pindahkan ke sampah, file-nya dipindah ke sampah Google Drive dan masih bisa dipulihkan selama 30 hari.",
  ],
  [
    "Apakah Laci mengambil data produk dari Shopee?",
    "Tidak. Laci hanya membaca ID toko dan ID produk dari link yang kamu tempel, supaya produk yang sama bisa dikenali di video lain.",
  ],
  [
    "Bisa untuk link selain Shopee, misalnya TikTok Shop, Tokopedia, atau Lazada?",
    "Belum. Saat ini Laci hanya mengenali link produk Shopee Indonesia, termasuk link pendek dan link affiliate. Link dari marketplace lain ditandai tidak valid dan tidak disimpan. Akun posting tetap boleh TikTok, Instagram, atau Facebook.",
  ],
  [
    "Bisa dipakai di HP?",
    "Bisa, lewat browser. Tampilannya dirancang untuk layar HP dulu, dan Laci bisa dipasang di layar utama supaya terbuka seperti aplikasi.",
  ],
  [
    "Bisa untuk beberapa akun?",
    "Bisa. Tambahkan akun Shopee Video, TikTok, Instagram, atau Facebook, lalu pilih akunnya saat menandai konten diposting. Satu video boleh dicatat di beberapa akun.",
  ],
];

function Faq() {
  return (
    <Pita id="faq" label="faq-label" warna="bg-card">
      <DrawerLabel nomor={5} id="faq-label">
        FAQ
      </DrawerLabel>
      {/* shortcut: <details name> bawaan browser, bukan Accordion shadcn (registry tidak terjangkau saat dibuat); ganti kalau butuh animasi buka-tutup. */}
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,48rem)_minmax(0,1fr)]">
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
      <KartuTanya className="mx-auto hidden w-full max-w-64 lg:block" />
      </div>
    </Pita>
  );
}

/** Ornamen FAQ: kartu indeks bertab "TANYA" dengan tanda tanya, dibalas gelembung jawaban. Gaya garis sama dengan LemariLaci. Dekoratif. */
function KartuTanya({ className }: { className?: string }) {
  const garis = { stroke: "currentColor", strokeOpacity: 0.22, strokeWidth: 2 };
  return (
    <svg viewBox="0 0 240 230" aria-hidden="true" className={cn("text-primary", className)}>
      <rect x="74" y="34" width="130" height="150" rx="12" fill="var(--card)" fillOpacity="0.6" transform="rotate(9 139 109)" {...garis} />
      <g transform="rotate(-4 110 125)">
        <rect x="40" y="32" width="62" height="22" rx="6" fill="var(--tint)" />
        <text x="49" y="47" fontSize="10" fontWeight="600" fontFamily="var(--font-mono)" letterSpacing="1" fill="var(--tint-foreground)">
          TANYA
        </text>
        <rect x="40" y="48" width="140" height="160" rx="12" fill="var(--card)" {...garis} />
        <text x="110" y="148" textAnchor="middle" fontSize="80" fontWeight="700" fontFamily="var(--font-display)" fill="currentColor">
          ?
        </text>
        <path d="M64 176h72M64 190h46" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" strokeLinecap="round" />
      </g>
      <g>
        <path d="M152 150h52a14 14 0 0 1 14 14v18a14 14 0 0 1-14 14h-30l-14 12v-12h-8a14 14 0 0 1-14-14v-18a14 14 0 0 1 14-14z" fill="var(--status-baru-soft)" stroke="var(--status-baru)" strokeOpacity="0.45" strokeWidth="2" />
        <path d="M164 173l8 8 16-16" fill="none" stroke="var(--status-baru)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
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
          Video berikutnya, simpan langsung di Laci.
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
          <p className="leading-relaxed">Arsip konten affiliate Shopee. Video dan foto tetap di Google Drive kamu.</p>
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
