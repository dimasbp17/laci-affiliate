import { and, desc, eq, getTableColumns, inArray } from "drizzle-orm";
import { Hono } from "hono";
import { cekLinkSchema, MAX_CEK_LINKS, produkBulkCreateSchema, produkFieldsSchema } from "@shared/schemas";
import { produkLinkAsli } from "@shared/shopee";
import type { HasilCek, ProdukItem } from "@shared/api-types";
import { produk } from "../db/schema";
import { HttpError, parseJson } from "../lib/http";
import { resolveShopeeLink } from "../lib/resolve-link";
import type { AppEnv } from "../types";

export const produkRoutes = new Hono<AppEnv>();

const { userId: _userId, ...kolom } = getTableColumns(produk);

// shortcut: ringkasan konten selalu kosong; diisi dari tabel konten di fase 3.
const denganRingkasan = <T extends object>(p: T) => ({
  ...p,
  ringkasan: { jumlahKonten: 0, terakhirDiposting: null, akun: null },
});

const produkTidakAda = () => new HttpError(404, "produk_not_found", "Produk tidak ditemukan. Mungkin sudah dihapus.");

function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id < 1) throw produkTidakAda();
  return id;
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
  const db = c.get("db");
  const existing = itemIds.length
    ? await db
        .select(kolom)
        .from(produk)
        .where(and(eq(produk.userId, c.get("user").id), inArray(produk.itemId, itemIds)))
    : [];
  const byKey = new Map(existing.map((p) => [`${p.shopId}.${p.itemId}`, p]));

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
    const item = p && (denganRingkasan(p) as unknown as ProdukItem);
    hasil.push(item ? { status: "sudah_ada", ...ids, produk: item } : { status: "baru", ...ids });
  });
  return c.json({ hasil });
});

produkRoutes.get("/", async (c) => {
  // shortcut: semua produk sekaligus tanpa paginasi; tambah paginasi kalau sudah ratusan produk.
  const rows = await c
    .get("db")
    .select(kolom)
    .from(produk)
    .where(eq(produk.userId, c.get("user").id))
    .orderBy(desc(produk.createdAt), desc(produk.id));
  return c.json({ produk: rows.map(denganRingkasan) });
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
  return c.json({ produk: results.flat().map(denganRingkasan) }, 201);
});

produkRoutes.get("/:id", async (c) => {
  const row = await c
    .get("db")
    .select(kolom)
    .from(produk)
    .where(and(eq(produk.id, parseId(c.req.param("id"))), eq(produk.userId, c.get("user").id)))
    .get();
  if (!row) throw produkTidakAda();
  return c.json({ produk: denganRingkasan(row) });
});

produkRoutes.put("/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  const body = await parseJson(c, produkFieldsSchema);
  const row = await c
    .get("db")
    .update(produk)
    .set({ ...body, updatedAt: new Date() })
    .where(and(eq(produk.id, id), eq(produk.userId, c.get("user").id)))
    .returning(kolom)
    .get();
  if (!row) throw produkTidakAda();
  return c.json({ produk: denganRingkasan(row) });
});

/** Data konten ikut terhapus lewat foreign key (fase 3). File di Google Drive tidak disentuh. */
produkRoutes.delete("/:id", async (c) => {
  const row = await c
    .get("db")
    .delete(produk)
    .where(and(eq(produk.id, parseId(c.req.param("id"))), eq(produk.userId, c.get("user").id)))
    .returning({ id: produk.id })
    .get();
  if (!row) throw produkTidakAda();
  return c.json({ ok: true });
});
