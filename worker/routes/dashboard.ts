import { and, count, desc, eq, gte, inArray, isNotNull, lt, sql } from "drizzle-orm";
import { Hono } from "hono";
import type { Dashboard } from "@shared/api-types";
import { KONTEN_STATUS } from "@shared/konten";
import { awalBulan, awalMinggu, tambahHari, toWIBDate, wibDateToInstant } from "@shared/lib/date";
import { hariSamaBulanLalu, hariTeraktif, jumlahRentang, streakPosting } from "@shared/lib/statistik";
import { konten, posting } from "../db/schema";
import type { AppEnv } from "../types";
import { keRingkas, selectRingkas } from "./konten";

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
  const milikUser = eq(konten.userId, userId);

  const sumKomisi = sql<number>`coalesce(sum(${posting.komisi}), 0)`.mapWith(Number);
  const milikPosting = eq(posting.userId, userId);

  const [[jumlah], [baru], perStatus, harianRows, siap, draft, [komisiTotal], cuanRows] = await db.batch([
    db.select({ n: count() }).from(konten).where(milikUser),
    db
      .select({ n: count() })
      .from(konten)
      .where(and(milikUser, gte(konten.createdAt, wibDateToInstant(senin)))),
    db.select({ status: konten.status, n: count() }).from(konten).where(milikUser).groupBy(konten.status),
    db
      .select({ tanggal: posting.tanggalPosting, n: count(), komisi: sumKomisi })
      .from(posting)
      .where(and(milikPosting, gte(posting.tanggalPosting, wibDateToInstant(dari)), lt(posting.tanggalPosting, wibDateToInstant(besok))))
      .groupBy(posting.tanggalPosting),
    selectRingkas(db)
      .where(and(milikUser, eq(konten.status, "siap")))
      .orderBy(desc(konten.updatedAt), desc(konten.id))
      .limit(12),
    selectRingkas(db)
      .where(and(milikUser, eq(konten.status, "draft")))
      .orderBy(desc(konten.updatedAt), desc(konten.id))
      .limit(6),
    db
      .select({ total: sumKomisi, terisi: count(posting.komisi) })
      .from(posting)
      .where(milikPosting),
    db
      .select({ kontenId: posting.kontenId, komisi: sumKomisi })
      .from(posting)
      .where(and(milikPosting, isNotNull(posting.komisi)))
      .groupBy(posting.kontenId)
      .having(sql`sum(${posting.komisi}) > 0`)
      .orderBy(desc(sql`sum(${posting.komisi})`), desc(posting.kontenId))
      .limit(5),
  ]);
  // Putaran kedua hanya kalau ada komisi: data kartu konten untuk daftar paling cuan.
  const cuanKonten = cuanRows.length
    ? await selectRingkas(db)
        .where(
          and(
            milikUser,
            inArray(
              konten.id,
              cuanRows.map((r) => r.kontenId),
            ),
          ),
        )
        .all()
    : [];

  const perHari = new Map<string, number>();
  const komisiPerHari = new Map<string, number>();
  for (const r of harianRows) {
    const t = toWIBDate(r.tanggal);
    perHari.set(t, (perHari.get(t) ?? 0) + r.n);
    komisiPerHari.set(t, (komisiPerHari.get(t) ?? 0) + r.komisi);
  }
  const harian: Dashboard["harian"] = [];
  for (let t = awalHeatmap; t <= hariIni; t = tambahHari(t, 1)) harian.push({ tanggal: t, jumlah: perHari.get(t) ?? 0 });

  // Date di KontenRingkas menjadi ISO string saat dikirim sebagai JSON.
  const body: Omit<Dashboard, "siap" | "draft" | "palingCuan"> = {
    jumlahKonten: jumlah?.n ?? 0,
    kontenMingguIni: baru?.n ?? 0,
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
    komisi: {
      bulanIni: jumlahRentang(komisiPerHari, awalBulan(hariIni), hariIni),
      bulanLalu: jumlahRentang(komisiPerHari, awalBulanLalu, sebulanLalu),
      total: komisiTotal?.total ?? 0,
      terisi: komisiTotal?.terisi ?? 0,
    },
  };
  const palingCuan = cuanRows.flatMap((r) => {
    const k = cuanKonten.find((x) => x.id === r.kontenId);
    return k ? [{ ...keRingkas(k), komisi: r.komisi }] : [];
  });
  return c.json({ ...body, siap: siap.map(keRingkas), draft: draft.map(keRingkas), palingCuan });
});
