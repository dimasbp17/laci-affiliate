import { and, eq, getTableColumns, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { toWIBDate, wibDateToInstant } from "@shared/lib/date";
import { kontenUpdateSchema } from "@shared/schemas";
import type { Db } from "../db/client";
import { akun, konten } from "../db/schema";
import { driveFile } from "../lib/drive";
import { driveError, fileDiSampah, isGoogleThumbnailHost } from "../lib/drive-errors";
import { HttpError, parseId, parseJson } from "../lib/http";
import type { AppEnv } from "../types";

export const kontenRoutes = new Hono<AppEnv>();

const { userId: _userId, ...kolomDasar } = getTableColumns(konten);
/** Kolom konten untuk API (+ nama akun), dipakai juga oleh rute produk. */
export const kolomKonten = { ...kolomDasar, akunNama: akun.namaAkun };

export const kontenTidakAda = () => new HttpError(404, "konten_not_found", "Konten tidak ditemukan. Mungkin sudah dihapus.");

/** Konten beserta nama akunnya. Filter user_id selalu ikut, digabung dengan kondisi tambahan. */
export function selectKonten(db: Db, userId: number, where: SQL) {
  return db
    .select(kolomKonten)
    .from(konten)
    .leftJoin(akun, eq(akun.id, konten.akunId))
    .where(and(eq(konten.userId, userId), where));
}

async function ambilFileId(db: Db, id: number, userId: number): Promise<string> {
  const row = await db
    .select({ fileId: konten.gdriveFileId })
    .from(konten)
    .where(and(eq(konten.id, id), eq(konten.userId, userId)))
    .get();
  if (!row) throw kontenTidakAda();
  return row.fileId;
}

kontenRoutes.put("/:id", async (c) => {
  const id = parseId(c.req.param("id"), kontenTidakAda);
  const body = await parseJson(c, kontenUpdateSchema);
  const db = c.get("db");
  const userId = c.get("user").id;

  if (body.akunId !== null) {
    const milik = await db
      .select({ id: akun.id })
      .from(akun)
      .where(and(eq(akun.id, body.akunId), eq(akun.userId, userId)))
      .get();
    if (!milik) throw new HttpError(400, "validation", "Akun tidak ditemukan. Pilih akun lain.");
  }
  // Diposting tanpa tanggal → hari ini (WIB).
  const tanggal = body.tanggalPosting ?? (body.status === "diposting" ? toWIBDate() : null);

  const updated = await db
    .update(konten)
    .set({ ...body, tanggalPosting: tanggal ? wibDateToInstant(tanggal) : null, updatedAt: new Date() })
    .where(and(eq(konten.id, id), eq(konten.userId, userId)))
    .returning({ id: konten.id })
    .get();
  if (!updated) throw kontenTidakAda();
  const row = await selectKonten(db, userId, eq(konten.id, id)).get();
  return c.json({ konten: row });
});

/** Hapus dari Laci saja; file di Google Drive tidak disentuh. */
kontenRoutes.delete("/:id", async (c) => {
  const row = await c
    .get("db")
    .delete(konten)
    .where(and(eq(konten.id, parseId(c.req.param("id"), kontenTidakAda)), eq(konten.userId, c.get("user").id)))
    .returning({ id: konten.id })
    .get();
  if (!row) throw kontenTidakAda();
  return c.json({ ok: true });
});

/**
 * Thumbnail dari Drive, di-proxy dengan token pengguna. thumbnailLink berumur pendek, jadi tidak disimpan;
 * browser boleh menyimpan gambarnya 5 menit. ?s=l untuk ukuran besar (pratinjau foto).
 */
kontenRoutes.get("/:id/thumbnail", async (c) => {
  const db = c.get("db");
  const fileId = await ambilFileId(db, parseId(c.req.param("id"), kontenTidakAda), c.get("user").id);
  const { accessToken, data } = await driveFile<{ thumbnailLink?: string }>(c.env, db, c.get("user").id, fileId, "thumbnailLink");
  if (!data.thumbnailLink || !isGoogleThumbnailHost(data.thumbnailLink)) {
    throw new HttpError(404, "no_thumbnail", "File ini belum punya thumbnail.");
  }
  const size = c.req.query("s") === "l" ? 1200 : 400;
  const img = await fetch(data.thumbnailLink.replace(/=s\d+$/, `=s${size}`), {
    headers: { Authorization: `Bearer ${accessToken}` },
  }).catch(() => null);
  if (!img?.ok || !img.body) throw driveError(img?.status ?? 0);
  return new Response(img.body, {
    headers: {
      "Content-Type": img.headers.get("Content-Type") ?? "image/jpeg",
      "Cache-Control": "private, max-age=300",
    },
  });
});

/** Cek file masih bisa dibuka (dipakai dialog konten untuk menampilkan error ramah) + link ke Drive. */
kontenRoutes.get("/:id/drive", async (c) => {
  const db = c.get("db");
  const fileId = await ambilFileId(db, parseId(c.req.param("id"), kontenTidakAda), c.get("user").id);
  const { data } = await driveFile<{ trashed?: boolean; webViewLink?: string }>(c.env, db, c.get("user").id, fileId, "trashed,webViewLink");
  if (data.trashed) throw fileDiSampah();
  return c.json({ webViewLink: data.webViewLink ?? `https://drive.google.com/file/d/${fileId}/view` });
});
