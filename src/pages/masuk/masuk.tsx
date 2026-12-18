import { Check, CircleAlert, SquareCheck } from "lucide-react";
import type { CSSProperties } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import { DrawerLabel } from "@/components/drawer-label";
import { IndexTab } from "@/components/index-card";
import { LemariLaci } from "@/components/lemari-laci";
import { Logo } from "@/components/logo";
import { STATUS } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { useAuthStatus } from "@/lib/auth";
import { cn } from "@/lib/utils";

/** Kode ?error= dari worker/routes/auth.ts (callback Google). */
const ERRORS: Record<string, string> = {
  batal: "Login dibatalkan. Coba lagi kalau sudah siap.",
  kedaluwarsa: "Proses login kedaluwarsa. Ulangi masuk dengan Google.",
  izin_drive: "Laci butuh izin Google Drive untuk menyimpan dan membuka kontenmu. Masuk lagi, lalu centang kotak Google Drive di layar Google.",
  gagal: "Gagal masuk dengan Google. Coba lagi.",
};

const KEUNGGULAN = [
  ["Konten di Drive", "Video dan foto tersimpan di Google Drive kamu sendiri."],
  ["Link produk", "Tempel semua link yang dipakai, tahu produk mana yang sudah ada di video lain."],
  ["Catat posting", "Catat tiap video diposting di akun mana dan kapan."],
] as const;

const IZIN = [
  "Laci hanya bisa membuka file yang kamu upload lewat Laci atau kamu pilih sendiri.",
  "Video dan foto tetap di Drive kamu, tidak lewat server Laci.",
  "Izin bisa dicabut kapan saja dari pengaturan akun Google.",
];

const label = "font-mono text-[11px] tracking-[0.12em] uppercase";
/** Urutan muncul baris kiri, sama dengan hero landing (animate-hero, jeda 90ms). */
const urutan = (i: number) => ({ "--i": i }) as CSSProperties;
const tautan = "rounded text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring";

/**
 * Halaman masuk: kanvas berlatar blob seperti hero landing + lembar yang ditarik keluar (DESIGN §8).
 * Tidak menunggu status login; yang sudah login dialihkan ke beranda.
 */
export function MasukPage() {
  const status = useAuthStatus();
  const [params] = useSearchParams();
  const error = params.get("error");

  if (status.data?.user) return <Navigate to="/beranda" replace />;

  return (
    <div className="min-h-dvh bg-background text-foreground md:grid md:h-dvh md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
      <title>Masuk · Laci</title>

      <aside aria-label="Tentang Laci" className="latar-arsip-panel flex flex-col px-6 pt-safe pb-12 md:justify-center md:px-12 md:py-10 lg:px-16">
        <Link
          to="/"
          aria-label="Laci, ke halaman awal"
          className="mt-5 self-start rounded-lg text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring md:absolute md:top-8 md:mt-0"
        >
          <Logo />
        </Link>

        <div className="mt-8 flex max-w-xl flex-col gap-3 md:mt-0 md:gap-4">
          <p className={cn(label, "animate-hero text-muted-foreground")} style={urutan(0)}>
            Arsip konten affiliate Shopee
          </p>
          <p className="font-display text-3xl leading-[1.05] font-semibold tracking-tight text-balance md:text-4xl xl:text-5xl">
            <span className="animate-hero inline-block" style={urutan(1)}>
              Semua video affiliate kamu,
            </span>{" "}
            <span className="animate-hero inline-block text-primary" style={urutan(2)}>
              rapi di satu laci.
            </span>
          </p>
        </div>

        {/* Gambar di samping poin, bukan di atas judul: panel kiri tidak bisa discroll, jadi tingginya tidak boleh bertambah. */}
        <div className="mt-10 hidden items-center gap-8 md:flex">
          <ol className="flex max-w-md min-w-0 flex-1 flex-col gap-5">
            {KEUNGGULAN.map(([judul, isi], i) => (
              <li key={judul} className="animate-hero flex flex-col gap-1.5" style={urutan(i + 3)}>
                {/* Gaya DrawerLabel; bukan h2 karena ini poin, bukan judul seksi. */}
                <div className="flex items-center gap-3">
                  <span className={cn(label, "shrink-0 text-muted-foreground")}>
                    <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span> · {judul}
                  </span>
                  <span className="h-px flex-1 bg-border" aria-hidden="true" />
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">{isi}</p>
              </li>
            ))}
          </ol>
          <LemariLaci className="mx-auto hidden w-44 shrink-0 xl:block 2xl:w-56" />
        </div>
      </aside>

      <main className="relative z-10 -mt-6 flex min-h-[58dvh] justify-center rounded-t-3xl bg-card px-6 pt-8 pb-safe animate-tarik md:mt-0 md:min-h-0 md:animate-none md:items-center md:overflow-y-auto md:rounded-none md:rounded-l-3xl md:px-10 md:py-8 md:shadow-[0_1px_2px_oklch(0_0_0/0.04)] md:dark:border-l">
        <div className="m-auto flex w-full max-w-[380px] flex-col gap-5 pb-8 md:pb-0">
          <div className="flex flex-col gap-3">
            <DrawerLabel nomor={1}>Masuk</DrawerLabel>
            <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight">Masuk ke Laci</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Pakai akun Google kamu. Kalau ini pertama kali, akun Laci langsung dibuat.
            </p>
          </div>

          {error && <Galat kode={error in ERRORS ? error : "gagal"} />}

          <div className="flex flex-col gap-3">
            {/* Kotak Drive di layar Google tidak tercentang secara bawaan dan mudah terlewat; petunjuknya sebelum tombol. */}
            <p className="flex gap-2.5 rounded-xl bg-tint p-3 text-sm leading-relaxed text-tint-foreground">
              <SquareCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                Di layar Google berikutnya, <strong className="font-semibold">centang kotak Google Drive</strong> sebelum menekan Lanjutkan.
              </span>
            </p>
            {/* Warna tombol & logo G mengikuti panduan branding "Sign in with Google" (tema terang/gelap Google),
                satu-satunya pengecualian aturan "tanpa warna merek" di DESIGN.md. Radius & tinggi = tombol Laci. */}
            <Button
              asChild
              variant="outline"
              className="h-11 w-full gap-3 rounded-xl border-[#747775] bg-white px-6 text-base font-medium text-[#1f1f1f] hover:bg-[#f2f2f2] hover:text-[#1f1f1f] md:h-11 md:px-6 dark:border-[#8e918f] dark:bg-[#131314] dark:text-[#e3e3e3] dark:hover:bg-[#1f1f21] dark:hover:text-[#e3e3e3]"
            >
              {/* Navigasi penuh (bukan fetch): server me-redirect ke Google. */}
              <a href="/api/auth/google/login">
                <GoogleG />
                Masuk dengan Google
              </a>
            </Button>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Dengan masuk, kamu menyetujui{" "}
              <Link to="/ketentuan" className={tautan}>
                ketentuan layanan
              </Link>{" "}
              dan{" "}
              <Link to="/privasi" className={tautan}>
                kebijakan privasi
              </Link>
              .
            </p>
          </div>

          <ol className="flex flex-col divide-y border-y md:hidden">
            {KEUNGGULAN.map(([judul, isi], i) => (
              <li key={judul} className="flex gap-3 py-2.5 text-sm">
                <span className="font-mono text-[11px] leading-5 text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <span className="font-medium">{judul}.</span> <span className="text-muted-foreground">{isi}</span>
                </span>
              </li>
            ))}
          </ol>

          <section aria-labelledby="izin-judul" className="flex flex-col items-start">
            <IndexTab tone="tint">
              <span id="izin-judul">IZIN GOOGLE</span>
            </IndexTab>
            <div className="flex w-full flex-col gap-3 rounded-2xl rounded-tl-none bg-tint p-5 text-tint-foreground">
              <p className="text-sm font-medium">Kenapa Laci butuh izin Google Drive?</p>
              <ul className="flex flex-col gap-2">
                {IZIN.map((isi) => (
                  <li key={isi} className="flex gap-2.5 text-xs leading-relaxed">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                    {isi}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <Link to="/" className={cn(tautan, "-my-3 inline-flex min-h-11 items-center self-start text-xs")}>
            Kembali ke halaman awal
          </Link>
        </div>
      </main>
    </div>
  );
}

/** Alert error login: invalid untuk kegagalan, pernah (peringatan) untuk izin Drive yang belum dicentang. */
function Galat({ kode }: { kode: string }) {
  const tone = kode === "izin_drive" ? STATUS.sudah_ada.className : STATUS.tidak_valid.className;
  return (
    <div role="alert" className={cn("flex gap-3 rounded-xl p-4", tone)}>
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="flex flex-col gap-1">
        <p className="text-sm leading-relaxed">{ERRORS[kode]}</p>
        <p className="font-mono text-[11px]">kode: {kode}</p>
      </div>
    </div>
  );
}

/** Logo "G" Google, warna resmi (aset tombol Sign in with Google). */
function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="size-5 shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
