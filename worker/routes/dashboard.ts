import { and, count, desc, eq, gte, lt } from "drizzle-orm";
import { Hono } from "hono";
import type { Dashboard } from "@shared/api-types";
import { KONTEN_STATUS } from "@shared/konten";
import { awalBulan, awalMinggu, tambahHari, toWIBDate, wibDateToInstant } from "@shared/lib/date";
import { hariSamaBulanLalu, hariTeraktif, jumlahRentang, streakPosting } from "@shared/lib/statistik";
import { akun, konten, produk } from "../db/schema";
import type { AppEnv } from "../types";

export const dashboardRoutes = new Hono<AppEnv>();

dashboardRoutes.get("/", async (c) => {
  const db = c.get("db");
  const userId = c.get("user").id;
  const hariIni = toWIBDate();
  const besok = tambahHari(hariIni, 1);
  const senin = awalMinggu(hariIni);
  const awalHeatmap = tambahHari(senin, -35); // 6 minggu, Senin–Minggu
  const sebulanLalu = hariSamaBulanLalu(hariIni);
  const awalBulanLalu = awalBulan(sebulanLalu);
  // shortcut: streak hanya dihitung dalam rentang data ini (±6–9 minggu); ambil lebih jauh kalau streak sepanjang itu jadi umum.
  const dari = awalBulanLalu < awalHeatmap ? awalBulanLalu : awalHeatmap;
  const diposting = and(eq(konten.userId, userId), eq(konten.status, "diposting"));

  const [[produkRow], [produkBaru], perStatus, harianRows, siap] = await db.batch([
    db.select({ n: count() }).from(produk).where(eq(produk.userId, userId)),
    db
      .select({ n: count() })
      .from(produk)
      .where(and(eq(produk.userId, userId), gte(produk.createdAt, wibDateToInstant(senin)))),
    db.select({ status: konten.status, n: count() }).from(konten).where(eq(konten.userId, userId)).groupBy(konten.status),
    db
      .select({ tanggal: konten.tanggalPosting, n: count() })
      .from(konten)
      .where(and(diposting, gte(konten.tanggalPosting, wibDateToInstant(dari)), lt(konten.tanggalPosting, wibDateToInstant(besok))))
      .groupBy(konten.tanggalPosting),
    db
      .select({
        id: konten.id,
        produkId: konten.produkId,
        produkNama: produk.nama,
        namaFile: konten.namaFile,
        tipe: konten.tipe,
        akunNama: akun.namaAkun,
        platform: konten.platform,
      })
      .from(konten)
      .innerJoin(produk, eq(produk.id, konten.produkId))
      .leftJoin(akun, eq(akun.id, konten.akunId))
      .where(and(eq(konten.userId, userId), eq(konten.status, "siap")))
      .orderBy(desc(konten.updatedAt), desc(konten.id))
      .limit(12),
  ]);

  const perHari = new Map<string, number>();
  for (const r of harianRows) {
    if (!r.tanggal) continue;
    const t = toWIBDate(r.tanggal);
    perHari.set(t, (perHari.get(t) ?? 0) + r.n);
  }
  const harian: Dashboard["harian"] = [];
  for (let t = awalHeatmap; t <= hariIni; t = tambahHari(t, 1)) harian.push({ tanggal: t, jumlah: perHari.get(t) ?? 0 });

  const body: Dashboard = {
    jumlahProduk: produkRow?.n ?? 0,
    produkMingguIni: produkBaru?.n ?? 0,
    konten: Object.fromEntries(KONTEN_STATUS.map((s) => [s, perStatus.find((r) => r.status === s)?.n ?? 0])) as Dashboard["konten"],
    minggu: {
      ini: jumlahRentang(perHari, senin, hariIni),
      lalu: jumlahRentang(perHari, tambahHari(senin, -7), tambahHari(hariIni, -7)),
    },
    bulan: {
      ini: jumlahRentang(perHari, awalBulan(hariIni), hariIni),
      lalu: jumlahRentang(perHari, awalBulanLalu, sebulanLalu),
    },
    harian,
    streak: streakPosting(perHari, hariIni),
    hariTeraktif: hariTeraktif(harian),
    siap,
  };
  return c.json(body);
});
