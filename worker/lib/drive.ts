import { escapeDriveQuery } from "@shared/lib/drive";
import type { Db } from "../db/client";
import { driveError } from "./drive-errors";
import { getGoogleAccessToken } from "./google";

type DriveEnv = Parameters<typeof getGoogleAccessToken>[0];

/** Panggil Drive API v3 dengan token pengguna. Melempar HttpError ramah kalau gagal. */
export async function driveApi<T>(env: DriveEnv, db: Db, userId: number, path: string, body?: unknown) {
  const { accessToken } = await getGoogleAccessToken(env, db, userId);
  let res: Response;
  try {
    res = await fetch(`https://www.googleapis.com/drive/v3/${path}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${accessToken}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw driveError(0);
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { errors?: { reason?: string }[] } } | null;
    throw driveError(res.status, body?.error?.errors?.[0]?.reason);
  }
  return { accessToken, data: (await res.json()) as T };
}

/** Metadata satu file Drive. */
export const driveFile = <T>(env: DriveEnv, db: Db, userId: number, fileId: string, fields: string) =>
  driveApi<T>(env, db, userId, `files/${encodeURIComponent(fileId)}?fields=${encodeURIComponent(fields)}&supportsAllDrives=true`);

const FOLDER_MIME = "application/vnd.google-apps.folder";

/** Buat folder baru bernama `nama` di dalam `parentId`, walaupun sudah ada folder bernama sama. */
export async function buatFolder(env: DriveEnv, db: Db, userId: number, nama: string, parentId: string) {
  const { data } = await driveApi<{ id: string }>(env, db, userId, "files?fields=id", { name: nama, mimeType: FOLDER_MIME, parents: [parentId] });
  return data.id;
}

/**
 * Cari folder bernama `nama` di dalam `parentId`, buat kalau belum ada. Dengan scope drive.file,
 * pencarian hanya melihat folder buatan Laci sendiri.
 */
export async function driveFolder(env: DriveEnv, db: Db, userId: number, nama: string, parentId: string) {
  const q = `name = '${escapeDriveQuery(nama)}' and mimeType = '${FOLDER_MIME}' and '${escapeDriveQuery(parentId)}' in parents and trashed = false`;
  const { data } = await driveApi<{ files: { id: string }[] }>(
    env,
    db,
    userId,
    `files?q=${encodeURIComponent(q)}&fields=files(id)&pageSize=1&orderBy=createdTime`,
  );
  return data.files[0]?.id ?? buatFolder(env, db, userId, nama, parentId);
}
