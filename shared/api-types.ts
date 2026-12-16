import type { Role } from "./access.ts";

/** Respons error semua endpoint. */
export interface ApiErrorBody {
  error: { code: string; message: string };
}

/** Pengguna yang sedang login. */
export interface Me {
  id: number;
  email: string;
  nama: string;
  foto: string | null;
  role: Role;
}

export interface AuthStatus {
  user: Me | null;
}

export interface GoogleAccessToken {
  accessToken: string;
  /** ISO 8601 */
  expiresAt: string;
}
