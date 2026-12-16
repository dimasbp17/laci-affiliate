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

export interface Produk {
  id: number;
  shopId: string;
  itemId: string;
  nama: string;
  linkAsli: string;
  linkAffiliate: string | null;
  harga: number | null;
  kategori: string | null;
  catatan: string | null;
  /** ISO 8601 */
  createdAt: string;
  updatedAt: string;
}

/** Ringkasan riwayat konten sebuah produk. */
export interface RingkasanKonten {
  jumlahKonten: number;
  /** ISO 8601 */
  terakhirDiposting: string | null;
  /** Nama akun konten yang terakhir diposting. */
  akun: string | null;
}

export interface ProdukItem extends Produk {
  ringkasan: RingkasanKonten;
}

export type HasilCek =
  | { status: "baru"; link: string; shopId: string; itemId: string }
  | { status: "sudah_ada"; link: string; shopId: string; itemId: string; produk: ProdukItem }
  | { status: "tidak_valid"; link: string; alasan: string };
