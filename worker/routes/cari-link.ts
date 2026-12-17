import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { Hono } from "hono";
import type { HasilCariLink } from "@shared/api-types";
import { tempelLinkSchema } from "@shared/schemas";
import { MAX_CEK_LINKS, pecahLink } from "@shared/shopee";
import { konten, linkProduk } from "../db/schema";
import { HttpError, parseJson } from "../lib/http";
import { resolveShopeeLink } from "../lib/resolve-link";
import type { AppEnv } from "../types";

export const cariLinkRoutes = new Hono<AppEnv>();

/**
 * Cari banyak link sekaligus (satu per baris): per produk, konten mana saja yang pernah menempelnya.
 * Link yang menunjuk produk sama digabung jadi satu hasil, urutan mengikuti input.
 */
cariLinkRoutes.post("/", async (c) => {
  const links = pecahLink((await parseJson(c, tempelLinkSchema)).teks);
  if (links.length === 0) throw new HttpError(400, "validation", "Tempel minimal satu link Shopee");
  if (links.length > MAX_CEK_LINKS) {
    throw new HttpError(400, "validation", `Maksimal ${MAX_CEK_LINKS} link sekali cari (kamu menempel ${links.length})`);
  }

  const resolved = await Promise.all(links.map((l) => resolveShopeeLink(l)));
  const itemIds = [...new Set(resolved.flatMap((r) => (r.ok ? [r.itemId] : [])))];
  const rows = itemIds.length
    ? await c
        .get("db")
        .select({
          shopId: linkProduk.shopId,
          itemId: linkProduk.itemId,
          id: konten.id,
          judul: konten.judul,
          status: konten.status,
          terakhirDiposting: sql<Date | null>`(select max(p.tanggal_posting) from posting p where p.konten_id = ${konten.id})`.mapWith(
            (v: number | null) => (v === null ? null : new Date(v * 1000)),
          ),
        })
        .from(linkProduk)
        .innerJoin(konten, eq(konten.id, linkProduk.kontenId))
        .where(and(eq(linkProduk.userId, c.get("user").id), inArray(linkProduk.itemId, itemIds)))
        .orderBy(desc(konten.updatedAt), desc(konten.id))
    : [];

  const seen = new Set<string>();
  const hasil: HasilCariLink[] = [];
  links.forEach((link, i) => {
    const r = resolved[i]!;
    if (!r.ok) return void hasil.push({ status: "tidak_valid", link, alasan: r.alasan });
    if (seen.has(`${r.shopId}.${r.itemId}`)) return;
    seen.add(`${r.shopId}.${r.itemId}`);
    const ids = { link, shopId: r.shopId, itemId: r.itemId };
    const dipakai = rows.filter((k) => k.shopId === r.shopId && k.itemId === r.itemId).map(({ shopId: _s, itemId: _i, ...k }) => k);
    // Date menjadi ISO string saat dikirim sebagai JSON, sesuai tipe HasilCariLink.
    hasil.push(
      dipakai.length
        ? { status: "dipakai", ...ids, konten: dipakai as unknown as (HasilCariLink & { status: "dipakai" })["konten"] }
        : { status: "belum", ...ids },
    );
  });
  return c.json({ hasil });
});
