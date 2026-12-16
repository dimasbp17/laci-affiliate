import type { GoogleAccessToken } from "@shared/api-types";
import { nextUploadOffset } from "@shared/lib/drive";
import { api, ApiError } from "./api";
import type { FileDrive } from "./google-picker";

/** Kelipatan 256 KiB (syarat Google). Potongan kecil = sedikit yang diulang saat sinyal putus. */
const CHUNK = 8 * 1024 * 1024;
const MAX_ULANG = 5;

const reauth = () => new ApiError(403, "google_reauth", "Akses Google perlu disambungkan ulang. Keluar, lalu masuk lagi dengan Google.");

function uploadError(status: number, body: string): ApiError {
  let reason: string | undefined;
  try {
    reason = (JSON.parse(body) as { error?: { errors?: { reason?: string }[] } }).error?.errors?.[0]?.reason;
  } catch {}
  if (status === 401) return reauth();
  if (reason === "storageQuotaExceeded") {
    return new ApiError(status, "drive_full", "Penyimpanan Google Drive kamu penuh. Kosongkan ruang di Drive, lalu coba lagi.");
  }
  if (status === 403 && reason?.toLowerCase().includes("limit")) {
    return new ApiError(status, "drive_quota", "Kuota Google Drive sedang habis. Coba lagi beberapa menit lagi.");
  }
  if (status === 404) return new ApiError(status, "upload_expired", "Sesi upload kedaluwarsa. Coba upload lagi.");
  return new ApiError(status, "upload_gagal", "Upload ke Google Drive gagal. Coba lagi.");
}

type Hasil = { status: number; range: string | null; body: string };

/** PUT ke URL sesi upload. XHR dipakai karena fetch tidak punya progress upload. */
function kirim(url: string, body: Blob | null, contentRange: string, onLoaded?: (n: number) => void): Promise<Hasil> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url);
    x.setRequestHeader("Content-Range", contentRange);
    if (onLoaded) x.upload.onprogress = (e) => onLoaded(e.loaded);
    x.onload = () => resolve({ status: x.status, range: x.getResponseHeader("Range"), body: x.responseText });
    x.onerror = () => reject(new Error("network"));
    x.send(body);
  });
}

const tunggu = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Upload satu file langsung dari browser ke Google Drive pengguna (upload resumable, per potongan 8 MB).
 * Sinyal putus atau error server Google → tunggu, tanya posisi terakhir ke Google, lanjutkan dari situ.
 */
export async function uploadKeDrive(file: File, folderId: string, onProgress: (fraksi: number) => void): Promise<FileDrive> {
  const { accessToken } = await api<GoogleAccessToken>("/api/google/token");
  const mimeType = file.type;
  let start: Response;
  try {
    start = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": mimeType,
        "X-Upload-Content-Length": String(file.size),
      },
      body: JSON.stringify({ name: file.name, mimeType, parents: [folderId] }),
    });
  } catch {
    throw new ApiError(0, "upload_gagal", "Google Drive tidak bisa dihubungi. Periksa koneksi internet, lalu coba lagi.");
  }
  if (!start.ok) throw uploadError(start.status, await start.text());
  const sesi = start.headers.get("Location");
  if (!sesi) throw uploadError(0, "");

  const size = file.size;
  let offset: number | null = 0; // null = posisi tidak diketahui, tanya Google dulu
  let gagal = 0;
  for (;;) {
    let r: Hasil | null = null;
    const dari: number | null = offset;
    try {
      if (dari === null) {
        r = await kirim(sesi, null, `bytes */${size}`);
      } else {
        const end = Math.min(dari + CHUNK, size);
        r = await kirim(sesi, file.slice(dari, end), `bytes ${dari}-${end - 1}/${size}`, (n) => onProgress((dari + n) / size));
      }
    } catch {
      // jaringan putus: diulang di bawah
    }
    if (r && (r.status === 200 || r.status === 201)) {
      onProgress(1);
      const f = JSON.parse(r.body) as { id: string; name: string; mimeType: string };
      return { gdriveFileId: f.id, namaFile: f.name, mimeType: f.mimeType };
    }
    if (r?.status === 308) {
      const next = nextUploadOffset(r.range);
      // Posisi harus maju; kalau tidak, hitung sebagai gagal supaya tidak berputar terus.
      if (dari === null || next > dari) {
        offset = next;
        gagal = 0;
        continue;
      }
    } else if (r && r.status < 500 && r.status !== 408 && r.status !== 429) {
      throw uploadError(r.status, r.body);
    }
    if (++gagal > MAX_ULANG) {
      throw new ApiError(0, "upload_gagal", "Upload terputus. Periksa koneksi internet, lalu coba lagi.");
    }
    await tunggu(1000 * 2 ** gagal);
    offset = null;
  }
}
