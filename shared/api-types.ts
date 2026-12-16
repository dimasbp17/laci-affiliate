import type { Role } from "./access.ts";
import type { KontenStatus, KontenTipe, Platform } from "./konten.ts";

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
  /** Konten berstatus draft/siap. */
  belumDiposting: number;
  /** Konten terbaru (untuk thumbnail kartu produk). */
  kontenTerbaruId: number | null;
}

export interface ProdukItem extends Produk {
  ringkasan: RingkasanKonten;
}

export type HasilCek =
  | { status: "baru"; link: string; shopId: string; itemId: string }
  | {
      status: "sudah_ada";
      link: string;
      shopId: string;
      itemId: string;
      produk: ProdukItem;
      /** Maks 4 konten terbaru produk ini, untuk mini-strip thumbnail. */
      kontenTerbaru: { id: number; tipe: KontenTipe }[];
    }
  | { status: "tidak_valid"; link: string; alasan: string };

export interface Akun {
  id: number;
  namaAkun: string;
  platform: Platform;
  createdAt: string;
}

export interface Konten {
  id: number;
  produkId: number;
  akunId: number | null;
  akunNama: string | null;
  gdriveFileId: string;
  namaFile: string;
  mimeType: string;
  tipe: KontenTipe;
  caption: string | null;
  hashtag: string | null;
  status: KontenStatus;
  platform: Platform | null;
  /** ISO 8601, pukul 00.00 WIB pada tanggal posting. */
  tanggalPosting: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateCaption {
  id: number;
  nama: string;
  isi: string;
  createdAt: string;
  updatedAt: string;
}

export interface KontenSiap {
  id: number;
  produkId: number;
  produkNama: string;
  namaFile: string;
  tipe: KontenTipe;
  akunNama: string | null;
  platform: Platform | null;
}

export interface Dashboard {
  jumlahProduk: number;
  /** Produk yang disimpan sejak Senin minggu ini. */
  produkMingguIni: number;
  konten: Record<KontenStatus, number>;
  /** Diposting Senin–hari ini vs rentang yang sama minggu lalu. */
  minggu: { ini: number; lalu: number };
  /** Diposting tanggal 1–hari ini vs rentang yang sama bulan lalu. */
  bulan: { ini: number; lalu: number };
  /** Heatmap: Senin 5 minggu lalu sampai hari ini (WIB), urut naik, termasuk hari tanpa posting. */
  harian: { tanggal: string; jumlah: number }[];
  /** Hari berturut-turut dengan posting sampai hari ini (atau kemarin). */
  streak: number;
  /** 0 = Senin … 6 = Minggu, dari rentang heatmap; null kalau belum ada posting. */
  hariTeraktif: number | null;
  /** Antrian: konten "siap posting" terbaru (maks 12). */
  siap: KontenSiap[];
}
