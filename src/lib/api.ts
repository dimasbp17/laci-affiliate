import type { ApiErrorBody } from "@shared/api-types";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type Listener = () => void;
const unauthorizedListeners = new Set<Listener>();

/** Dipanggil saat server membalas 401 (sesi habis / dihapus). */
export function onUnauthorized(listener: Listener): () => void {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

export async function api<T>(
  path: string,
  options: { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const { method = "GET", body, signal } = options;
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      signal,
      credentials: "same-origin",
      // Permintaan yang mengubah data selalu JSON (lolos pemeriksaan CSRF server).
      headers: method === "GET" ? { Accept: "application/json" } : { "Content-Type": "application/json", Accept: "application/json" },
      body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new ApiError(0, "network", "Tidak bisa terhubung. Periksa koneksi internet.");
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* body kosong / bukan JSON */
  }

  if (!res.ok) {
    const err = (data as Partial<ApiErrorBody> | null)?.error;
    if (res.status === 401) unauthorizedListeners.forEach((l) => l());
    throw new ApiError(res.status, err?.code ?? "unknown", err?.message ?? "Terjadi kesalahan. Coba lagi.");
  }
  return data as T;
}

export function errorMessage(err: unknown): string {
  return err instanceof ApiError ? err.message : "Terjadi kesalahan. Coba lagi.";
}
