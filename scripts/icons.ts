/**
 * Buat aset statis dari token warna di src/index.css:
 * - public/og.png (1200×630) untuk Open Graph & Twitter card
 * - public/icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png untuk PWA
 *
 * Jalankan ulang (`pnpm icons`) setelah mengubah token warna atau judul hero.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";

const css = readFileSync("src/index.css", "utf8");
const awal = css.indexOf(":root {");
const root = css.slice(awal, css.indexOf("}", awal));

/** Token :root (mode terang) → hex, supaya gambar selalu ikut DESIGN.md. */
function token(name: string): string {
  const m = root.match(new RegExp(`--${name}:\\s*oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)\\)`));
  if (!m) throw new Error(`Token --${name} tidak ditemukan di :root`);
  return oklchToHex(Number(m[1]), Number(m[2]), Number(m[3]));
}

function oklchToHex(L: number, C: number, H: number): string {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return `#${lin
    .map((c) => {
      const v = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
      return Math.round(Math.min(1, Math.max(0, v)) * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;
}

const warna = {
  bg: token("background"),
  primary: token("primary"),
  ink: token("ink"),
  inkFg: token("ink-foreground"),
  tint: token("tint"),
  heat1: token("heat-1"),
};

/** Tanda logo Laci (sama dengan src/components/logo.tsx), viewBox 48. */
const mark = (stroke: string) =>
  `<rect x="6" y="8" width="36" height="32" rx="8" fill="none" stroke="${stroke}" stroke-width="4"/><path d="M6 22h36" stroke="${stroke}" stroke-width="4"/><path d="M19 31h10" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>`;

function png(svg: string, width: number, out: string) {
  writeFileSync(out, new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng());
  console.log(`✓ ${out}`);
}

// Ikon biasa: ubin membulat seperti public/icon.svg.
const ikon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="${warna.bg}"/>${mark(warna.primary)}</svg>`;
png(ikon, 192, "public/icon-192.png");
png(ikon, 512, "public/icon-512.png");
// Maskable & Apple: latar penuh (OS yang memotong sudutnya), tanda di dalam zona aman 80%.
const penuh = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="${warna.bg}"/><g transform="translate(9.6 9.6) scale(0.6)">${mark(warna.primary)}</g></svg>`;
png(penuh, 512, "public/icon-maskable-512.png");
png(penuh, 180, "public/apple-touch-icon.png");

// OG image.
const font = (file: string) => readFileSync(`node_modules/@fontsource/${file}`);
// Satori menerima objek elemen mentah (tanpa JSX); tipe ReactNode-nya tidak cocok dengan bentuk ini.
const el = (type: string, style: Record<string, unknown>, children?: unknown) => ({ type, props: { style, children } }) as unknown as React.ReactNode;

const og = await satori(
  // Satori menghitung width/height tanpa padding: 1056 + 2×72 = 1200, 486 + 2×72 = 630.
  el("div", { width: 1056, height: 486, display: "flex", flexDirection: "column", padding: 72, background: warna.ink, color: warna.inkFg }, [
    el("div", { display: "flex", alignItems: "center", gap: 20 }, [
      { type: "img", props: { width: 64, height: 64, src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${mark(warna.heat1)}</svg>`)}` } },
      el("span", { fontFamily: "Bricolage", fontWeight: 600, fontSize: 44, letterSpacing: -1 }, "Laci"),
    ]),
    el("div", { display: "flex", flexDirection: "column", gap: 4, width: 1000, marginTop: "auto" }, [
      el("span", { fontFamily: "Bricolage", fontWeight: 700, fontSize: 72, lineHeight: 1.05, letterSpacing: -2 }, "Pernah bikin video produk ini belum?"),
      el("span", { fontFamily: "Bricolage", fontWeight: 700, fontSize: 72, lineHeight: 1.05, letterSpacing: -2, color: warna.heat1 }, "Laci tahu jawabannya."),
    ]),
    el("span", { fontFamily: "Geist", fontSize: 28, marginTop: 24, color: warna.tint }, "Catat dan cek konten affiliate Shopee. File tetap di Google Drive kamu."),
  ]),
  {
    width: 1200,
    height: 630,
    fonts: [
      { name: "Bricolage", data: font("bricolage-grotesque/files/bricolage-grotesque-latin-600-normal.woff"), weight: 600 },
      { name: "Bricolage", data: font("bricolage-grotesque/files/bricolage-grotesque-latin-700-normal.woff"), weight: 700 },
      { name: "Geist", data: font("geist/files/geist-latin-400-normal.woff"), weight: 400 },
    ],
  },
);
png(og, 1200, "public/og.png");
