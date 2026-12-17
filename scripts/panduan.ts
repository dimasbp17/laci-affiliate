/**
 * Cetak docs/panduan.html → public/panduan-laci.pdf lewat Chrome/Edge headless (CDP Page.printToPDF).
 * Jalankan: pnpm panduan. Path browser bisa diganti lewat env BROWSER.
 * Halaman: 1 sampul, 2 daftar isi, lalu satu halaman per bab. Nomor di daftar isi diisi dari urutan itu.
 * shortcut: nomor halaman mengandalkan "satu bab = satu halaman" (dicek lewat jumlah halaman PDF); kalau ada
 * bab yang memanjang, script berhenti. Saat itu terjadi, hitung halaman per bab dari hasil cetak.
 * shortcut: path default hanya Edge di Windows; isi BROWSER di macOS/Linux.
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const BROWSER = process.env.BROWSER ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const sumber = pathToFileURL(resolve("docs/panduan.html")).href;
const tujuan = resolve("public/panduan-laci.pdf");
const profil = mkdtempSync(join(tmpdir(), "laci-panduan-"));
const port = 9400 + Math.floor(Math.random() * 400);
const tidur = (ms: number) => new Promise((r) => setTimeout(r, ms));

const browser = spawn(BROWSER, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, "--allow-file-access-from-files", "about:blank"], { stdio: "ignore" });

try {
  let wsUrl: string | undefined;
  for (let i = 0; i < 50 && !wsUrl; i++) {
    await tidur(200);
    try {
      const targets = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
      wsUrl = targets.find((t) => t.type === "page")?.webSocketDebuggerUrl;
    } catch {}
  }
  if (!wsUrl) throw new Error(`Browser tidak bisa dibuka: ${BROWSER}`);

  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const tunggu = new Map<number, (v: any) => void>();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(String(e.data));
    if (m.id && tunggu.has(m.id)) tunggu.get(m.id)!(m), tunggu.delete(m.id);
  });
  const kirim = (method: string, params = {}) =>
    new Promise<any>((r) => {
      const i = ++id;
      tunggu.set(i, r);
      ws.send(JSON.stringify({ id: i, method, params }));
    });

  await kirim("Page.enable");
  await kirim("Page.navigate", { url: sumber });
  await tidur(1500);
  const fonts = await kirim("Runtime.evaluate", { expression: "document.fonts.ready.then(() => [...document.fonts].filter(f => f.status === 'loaded').length)", awaitPromise: true, returnByValue: true });
  if (!fonts.result?.result?.value) throw new Error("Font panduan tidak termuat; jalankan pnpm install dulu.");

  const jumlahBab = (
    await kirim("Runtime.evaluate", {
      expression: `(() => { const s = [...document.querySelectorAll('[data-hal]')]; s.forEach((e, i) => (e.textContent = String(i + 3))); return s.length; })()`,
      returnByValue: true,
    })
  ).result.result.value as number;

  const kaki = `<div style="width:100%;padding:0 18mm;font:8px ui-monospace,monospace;color:#6b6f80;display:flex;justify-content:space-between">
    <span>Laci · Buku panduan</span><span class="pageNumber"></span></div>`;
  const pdf = await kirim("Page.printToPDF", {
    preferCSSPageSize: true,
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate: kaki,
    generateDocumentOutline: true,
  });
  if (!pdf.result?.data) throw new Error(`Gagal mencetak PDF: ${JSON.stringify(pdf.error)}`);
  const isi = Buffer.from(pdf.result.data, "base64");
  const halaman = isi.toString("latin1").match(/\/Type\s*\/Page[^s]/g)?.length ?? 0;
  if (halaman !== jumlahBab + 2) {
    throw new Error(`PDF ${halaman} halaman, harusnya ${jumlahBab + 2} (sampul + daftar isi + ${jumlahBab} bab). Ada bab yang lebih dari satu halaman; nomor di daftar isi jadi salah.`);
  }
  writeFileSync(tujuan, isi);
  console.log(`✓ ${tujuan} (${halaman} halaman)`);
  ws.close();
} finally {
  browser.kill();
  await tidur(300);
  rmSync(profil, { recursive: true, force: true });
}
