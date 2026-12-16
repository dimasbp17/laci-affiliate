import type { Db } from "../db/client";
import { driveError } from "./drive-errors";
import { getGoogleAccessToken } from "./google";

type DriveEnv = Parameters<typeof getGoogleAccessToken>[0];

/** Metadata satu file Drive dengan token pengguna. Melempar HttpError ramah kalau gagal. */
export async function driveFile<T>(env: DriveEnv, db: Db, userId: number, fileId: string, fields: string) {
  const { accessToken } = await getGoogleAccessToken(env, db, userId);
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=${encodeURIComponent(fields)}&supportsAllDrives=true`;
  let res: Response;
  try {
    res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  } catch {
    throw driveError(0);
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { errors?: { reason?: string }[] } } | null;
    throw driveError(res.status, body?.error?.errors?.[0]?.reason);
  }
  return { accessToken, data: (await res.json()) as T };
}
