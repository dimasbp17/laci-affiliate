import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import type { Db } from "../db/client";
import { kontenFile } from "../db/schema";
import { driveFile } from "../lib/drive";
import { driveError, fileDiSampah, isGoogleThumbnailHost } from "../lib/drive-errors";
import { HttpError, parseId } from "../lib/http";
import type { AppEnv } from "../types";

/** Akses ke file Drive milik konten, per baris konten_file. */
export const kontenFileRoutes = new Hono<AppEnv>();

const fileTidakAda = () => new HttpError(404, "file_not_found", "File tidak ditemukan. Mungkin sudah dilepas dari kontennya.");

async function ambilFileId(db: Db, raw: string, userId: number): Promise<string> {
  const row = await db
    .select({ fileId: kontenFile.gdriveFileId })
    .from(kontenFile)
    .where(and(eq(kontenFile.id, parseId(raw, fileTidakAda)), eq(kontenFile.userId, userId)))
    .get();
  if (!row) throw fileTidakAda();
  return row.fileId;
}

/**
 * Thumbnail dari Drive, di-proxy dengan token pengguna. thumbnailLink berumur pendek, jadi tidak disimpan;
 * browser boleh menyimpan gambarnya sehari (isi file dengan ID yang sama praktis tidak berubah). ?s=l untuk ukuran besar (pratinjau foto).
 */
kontenFileRoutes.get("/:id/thumbnail", async (c) => {
  const db = c.get("db");
  const fileId = await ambilFileId(db, c.req.param("id"), c.get("user").id);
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
      "Cache-Control": "private, max-age=86400",
    },
  });
});

/** Cek file masih bisa dibuka (untuk error ramah di UI) + link ke Drive. */
kontenFileRoutes.get("/:id/drive", async (c) => {
  const db = c.get("db");
  const fileId = await ambilFileId(db, c.req.param("id"), c.get("user").id);
  const { data } = await driveFile<{ trashed?: boolean; webViewLink?: string }>(c.env, db, c.get("user").id, fileId, "trashed,webViewLink");
  if (data.trashed) throw fileDiSampah();
  return c.json({ webViewLink: data.webViewLink ?? `https://drive.google.com/file/d/${fileId}/view` });
});
