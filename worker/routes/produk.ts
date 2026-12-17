import { and, count, desc, eq, getTableColumns, inArray, isNotNull, sql } from "drizzle-orm";
import { Hono } from "hono";
import type { HasilCek, ProdukItem } from "@shared/api-types";
import { tipeDariMime } from "@shared/konten";
import { PRODUK_PER_HALAMAN, parseProdukQuery } from "@shared/produk-filter";
import { namaFolderProduk } from "@shared/lib/drive";
import { cekLinkSchema, kontenTambahSchema, MAX_CEK_LINKS, produkBulkCreateSchema, produkFieldsSchema } from "@shared/schemas";
import { produkLinkAsli } from "@shared/shopee";
import type { Db } from "../db/client";
import { konten, produk } from "../db/schema";
import { driveFolder } from "../lib/drive";
import { HttpError, parseId, parseJson } from "../lib/http";
import { resolveShopeeLink } from "../lib/resolve-link";
import type { AppEnv } from "../types";
import { selectKonten } from "./konten";

export const produkRoutes = new Hono<AppEnv>();

const { userId: _userId, ...kolom } = getTableColumns(produk);

/**
 * Ringkasan riwayat konten per produk: subquery berkorelasi ke "produk"."id".
 * Ditulis dengan alias eksplisit karena Drizzle tidak memberi nama tabel pada kolom query satu tabel
 * (tanpa alias, "id" di dalam subquery jadi ambigu).
 */
const ringkasan = {
  jumlahKonten: sql<number>`(select count(*) from konten k where k.produk_id = "produk"."id")`,
  terakhirDiposting: sql<Date | null>`(select max(k.tanggal_posting) from konten k where k.produk_id = "produk"."id" and k.status = 'diposting')`.mapWith(
    konten.tanggalPosting,
  ),
  akun: sql<string | null>`(select a.nama_akun from konten k join akun a on a.id = k.akun_id where k.produk_id = "produk"."id" and k.status = 'diposting' order by k.tanggal_posting desc, k.id desc limit 1)`,
  belumDiposting: sql<number>`(select count(*) from konten k where k.produk_id = "produk"."id" and k.status != 'diposting')`,
  kontenTerbaruId: sql<number | null>`(select k.id from konten k where k.produk_id = "produk"."id" order by k.created_at desc, k.id desc limit 1)`,
};
const kolomLengkap = { ...kolom, ringkasan };
const RINGKASAN_KOSONG = { jumlahKonten: 0, terakhirDiposting: null, akun: null, belumDiposting: 0, kontenTerbaruId: null };

const produkTidakAda = () => new HttpError(404, "produk_not_found", "Produk tidak ditemukan. Mungkin sudah dihapus.");

async function ambilProduk(db: Db, id: number, userId: number) {
  const row = await db
    .select(kolomLengkap)
    .from(produk)
    .where(and(eq(produk.id, id), eq(produk.userId, userId)))
    .get();
  if (!row) throw produkTidakAda();
  return row;
}

/**
 * Cek banyak link sekaligus (satu per baris). Link yang menunjuk produk sama digabung jadi satu hasil,
 * urutan mengikuti input.
 */
produkRoutes.post("/cek", async (c) => {
  const { teks } = await parseJson(c, cekLinkSchema);
  const links = [...new Set(teks.split(/\r?\n/).map((l) => l.trim()).filter(Boolean))];
  if (links.length === 0) throw new HttpError(400, "validation", "Tempel minimal satu link Shopee");
  if (links.length > MAX_CEK_LINKS) {
    throw new HttpError(400, "validation", `Maksimal ${MAX_CEK_LINKS} link sekali cek (kamu menempel ${links.length})`);
  }

  const resolved = await Promise.all(links.map((l) => resolveShopeeLink(l)));
  const itemIds = [...new Set(resolved.flatMap((r) => (r.ok ? [r.itemId] : [])))];
  const existing = itemIds.length
    ? await c
        .get("db")
        .select(kolomLengkap)
        .from(produk)
        .where(and(eq(produk.userId, c.get("user").id), inArray(produk.itemId, itemIds)))
    : [];
  const byKey = new Map(existing.map((p) => [`${p.shopId}.${p.itemId}`, p]));
  const kontenRows = existing.length
    ? await c
        .get("db")
        .select({ id: konten.id, tipe: konten.tipe, produkId: konten.produkId })
        .from(konten)
        .where(and(eq(konten.userId, c.get("user").id), inArray(konten.produkId, existing.map((p) => p.id))))
        .orderBy(desc(konten.createdAt), desc(konten.id))
    : [];
  const kontenPerProduk = new Map<number, { id: number; tipe: (typeof kontenRows)[number]["tipe"] }[]>();
  for (const { produkId, ...k } of kontenRows) {
    const list = kontenPerProduk.get(produkId) ?? [];
    if (list.length < 4) list.push(k);
    kontenPerProduk.set(produkId, list);
  }

  const seen = new Set<string>();
  const hasil: HasilCek[] = [];
  links.forEach((link, i) => {
    const r = resolved[i]!;
    if (!r.ok) {
      hasil.push({ status: "tidak_valid", link, alasan: r.alasan });
      return;
    }
    const key = `${r.shopId}.${r.itemId}`;
    if (seen.has(key)) return;
    seen.add(key);
    const p = byKey.get(key);
    const ids = { link, shopId: r.shopId, itemId: r.itemId };
    // Date di baris DB menjadi ISO string saat dikirim sebagai JSON, sesuai tipe ProdukItem.
    if (!p) return void hasil.push({ status: "baru", ...ids });
    hasil.push({ status: "sudah_ada", ...ids, produk: p as unknown as ProdukItem, kontenTerbaru: kontenPerProduk.get(p.id) ?? [] });
  });
  return c.json({ hasil });
});

/** Daftar produk per halaman, terbaru dulu. Cari, kategori, dan status konten difilter di database. */
produkRoutes.get("/", async (c) => {
  const q = parseProdukQuery(c.req.query());
  const db = c.get("db");
  const milikUser = eq(produk.userId, c.get("user").id);
  const syarat = [milikUser];
  // shortcut: lower() SQLite hanya ASCII, jadi huruf besar non-latin di nama tidak cocok; ganti ke kolom nama_cari kalau perlu.
  if (q.cari) syarat.push(sql`instr(lower(${produk.nama}), ${q.cari.toLowerCase()}) > 0`);
  if (q.kategori) syarat.push(eq(produk.kategori, q.kategori));
  if (q.konten === "tanpa_konten") syarat.push(sql`not exists (select 1 from konten k where k.produk_id = "produk"."id")`);
  if (q.konten === "belum_diposting") syarat.push(sql`exists (select 1 from konten k where k.produk_id = "produk"."id" and k.status != 'diposting')`);
  if (q.konten === "sudah_diposting") syarat.push(sql`exists (select 1 from konten k where k.produk_id = "produk"."id" and k.status = 'diposting')`);
  const where = and(...syarat);

  const [rows, [cocok], [semua]] = await db.batch([
    db
      .select(kolomLengkap)
      .from(produk)
      .where(where)
      .orderBy(desc(produk.createdAt), desc(produk.id))
      .limit(PRODUK_PER_HALAMAN)
      .offset((q.halaman - 1) * PRODUK_PER_HALAMAN),
    db.select({ n: count() }).from(produk).where(where),
    db.select({ n: count() }).from(produk).where(milikUser),
  ]);
  return c.json({ produk: rows, total: cocok?.n ?? 0, totalSemua: semua?.n ?? 0, perHalaman: PRODUK_PER_HALAMAN });
});

/** Kategori yang pernah dipakai, untuk filter dan saran input kategori. */
produkRoutes.get("/kategori", async (c) => {
  const rows = await c
    .get("db")
    .selectDistinct({ kategori: produk.kategori })
    .from(produk)
    .where(and(eq(produk.userId, c.get("user").id), isNotNull(produk.kategori)))
    .orderBy(produk.kategori);
  return c.json({ kategori: rows.map((r) => r.kategori!) });
});

/** Simpan satu atau banyak produk. Yang sudah ada (user, shop, item sama) dilewati, tidak ditimpa. */
produkRoutes.post("/", async (c) => {
  const { produk: items } = await parseJson(c, produkBulkCreateSchema);
  const db = c.get("db");
  const userId = c.get("user").id;
  // Satu insert per produk dalam satu batch: D1 membatasi 100 parameter per query.
  const queries = items.map((p) =>
    db
      .insert(produk)
      .values({ ...p, userId, linkAsli: produkLinkAsli(p) })
      .onConflictDoNothing()
      .returning(kolom),
  );
  const results = await db.batch(queries as [(typeof queries)[number], ...typeof queries]);
  return c.json({ produk: results.flat().map((p) => ({ ...p, ringkasan: RINGKASAN_KOSONG })) }, 201);
});

produkRoutes.get("/:id", async (c) => {
  return c.json({ produk: await ambilProduk(c.get("db"), parseId(c.req.param("id"), produkTidakAda), c.get("user").id) });
});

produkRoutes.put("/:id", async (c) => {
  const id = parseId(c.req.param("id"), produkTidakAda);
  const body = await parseJson(c, produkFieldsSchema);
  const db = c.get("db");
  const updated = await db
    .update(produk)
    .set({ ...body, updatedAt: new Date() })
    .where(and(eq(produk.id, id), eq(produk.userId, c.get("user").id)))
    .returning({ id: produk.id })
    .get();
  if (!updated) throw produkTidakAda();
  return c.json({ produk: await ambilProduk(db, id, c.get("user").id) });
});

/** Data konten ikut terhapus lewat foreign key. File di Google Drive tidak disentuh. */
produkRoutes.delete("/:id", async (c) => {
  const row = await c
    .get("db")
    .delete(produk)
    .where(and(eq(produk.id, parseId(c.req.param("id"), produkTidakAda)), eq(produk.userId, c.get("user").id)))
    .returning({ id: produk.id })
    .get();
  if (!row) throw produkTidakAda();
  return c.json({ ok: true });
});

/* ---------- Konten per produk ---------- */

produkRoutes.get("/:id/konten", async (c) => {
  const db = c.get("db");
  const userId = c.get("user").id;
  const id = parseId(c.req.param("id"), produkTidakAda);
  await ambilProduk(db, id, userId);
  const rows = await selectKonten(db, userId, eq(konten.produkId, id)).orderBy(desc(konten.createdAt), desc(konten.id));
  return c.json({ konten: rows });
});

/** Simpan file yang dipilih lewat Google Picker. File yang sudah ada di produk ini dilewati. */
produkRoutes.post("/:id/konten", async (c) => {
  const db = c.get("db");
  const userId = c.get("user").id;
  const produkId = parseId(c.req.param("id"), produkTidakAda);
  const { files } = await parseJson(c, kontenTambahSchema);
  await ambilProduk(db, produkId, userId);

  const queries = files.map((f) =>
    db
      .insert(konten)
      .values({ ...f, userId, produkId, tipe: tipeDariMime(f.mimeType)! })
      .onConflictDoNothing()
      .returning({ id: konten.id }),
  );
  const results = await db.batch(queries as [(typeof queries)[number], ...typeof queries]);
  return c.json({ ditambah: results.flat().length }, 201);
});

/** Folder tujuan upload di Drive pengguna: Laci/<nama produk>, dibuat kalau belum ada. */
produkRoutes.post("/:id/folder", async (c) => {
  const db = c.get("db");
  const userId = c.get("user").id;
  const p = await ambilProduk(db, parseId(c.req.param("id"), produkTidakAda), userId);
  const root = await driveFolder(c.env, db, userId, "Laci", "root");
  return c.json({ folderId: await driveFolder(c.env, db, userId, namaFolderProduk(p.nama), root) });
});
