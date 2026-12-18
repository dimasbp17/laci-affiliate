import type { Role } from "./access.ts";
import type { FilePeran, KontenStatus, KontenTipe, Platform } from "./konten.ts";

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

export interface Akun {
  id: number;
  namaAkun: string;
  platform: Platform;
  createdAt: string;
}

export interface TemplateCaption {
  id: number;
  nama: string;
  isi: string;
  createdAt: string;
  updatedAt: string;
}

/* ---------- Konten (v2): satu video/postingan adalah pusat aplikasi ---------- */

/** Satu file Drive di dalam konten. */
export interface KontenFile {
  id: number;
  gdriveFileId: string;
  namaFile: string;
  mimeType: string;
  tipe: KontenTipe;
  peran: FilePeran;
  /** ISO 8601 */
  createdAt: string;
}

/** Link produk Shopee yang ditempel ke konten (biasanya diisi saat/sesudah posting). */
export interface LinkProduk {
  id: number;
  shopId: string;
  itemId: string;
  /** Link seperti ditempel pengguna (mis. link affiliate). */
  link: string;
  /** Link produk bersih hasil parse. */
  linkAsli: string;
  nama: string | null;
  createdAt: string;
  /** Jumlah konten LAIN milik pengguna yang menempel produk yang sama. */
  dipakaiLain: number;
}

/** Catatan satu kali posting: konten yang sama boleh diposting ke beberapa platform/akun. */
export interface Posting {
  id: number;
  akunId: number | null;
  akunNama: string | null;
  platform: Platform | null;
  /** ISO 8601, pukul 00.00 WIB pada tanggal posting. */
  tanggalPosting: string;
  /** Rupiah, diisi manual; null = belum diisi. */
  komisi: number | null;
  createdAt: string;
}

/** Konten di daftar, antrian, dan hasil cari: tanpa isi file/link/posting lengkap. */
export interface KontenRingkas {
  id: number;
  judul: string;
  status: KontenStatus;
  tag: string[];
  createdAt: string;
  updatedAt: string;
  /** File untuk thumbnail: file "jadi" pertama, atau file pertama kalau belum ada yang jadi. */
  thumb: { id: number; tipe: KontenTipe } | null;
  jumlahFile: number;
  jumlahLink: number;
  postingTerakhir: { tanggal: string; platform: Platform | null; akunNama: string | null } | null;
}

export interface KontenDetail {
  id: number;
  judul: string;
  status: KontenStatus;
  caption: string | null;
  hashtag: string | null;
  tag: string[];
  gdriveFolderId: string | null;
  createdAt: string;
  updatedAt: string;
  /** Urut: jadi dulu, lalu mentah; masing-masing urut waktu ditambahkan. */
  file: KontenFile[];
  link: LinkProduk[];
  /** Terbaru dulu. */
  posting: Posting[];
}

export interface KontenHalaman {
  konten: KontenRingkas[];
  /** Jumlah konten yang cocok dengan filter. */
  total: number;
  /** Jumlah semua konten milik pengguna, tanpa filter. */
  totalSemua: number;
  perHalaman: number;
}

/** Hasil menempel banyak link ke konten. */
export interface HasilTempelLink {
  ditambah: LinkProduk[];
  /** Link valid yang produknya sudah tertempel di konten ini. */
  dilewati: number;
  tidakValid: { link: string; alasan: string }[];
}

/** Hasil cari link: video mana saja yang pernah menempel produk ini. */
export type HasilCariLink =
  | {
      status: "dipakai";
      link: string;
      shopId: string;
      itemId: string;
      konten: { id: number; judul: string; status: KontenStatus; terakhirDiposting: string | null }[];
    }
  | { status: "belum"; link: string; shopId: string; itemId: string }
  | { status: "tidak_valid"; link: string; alasan: string };

export interface TagDipakai {
  nama: string;
  jumlah: number;
}

export interface Dashboard {
  jumlahKonten: number;
  /** Konten yang dibuat sejak Senin minggu ini. */
  kontenMingguIni: number;
  konten: Record<KontenStatus, number>;
  /** Posting Senin–hari ini vs rentang yang sama minggu lalu. */
  minggu: { ini: number; lalu: number };
  /** Posting tanggal 1–hari ini vs rentang yang sama bulan lalu. */
  bulan: { ini: number; lalu: number };
  /** Heatmap: Senin 5 minggu lalu sampai hari ini (WIB), urut naik, termasuk hari tanpa posting. */
  harian: { tanggal: string; jumlah: number }[];
  /** Hari berturut-turut dengan posting sampai hari ini (atau kemarin). */
  streak: number;
  /** 0 = Senin … 6 = Minggu, dari rentang heatmap; null kalau belum ada posting. */
  hariTeraktif: number | null;
  /** Antrian: konten "siap posting", terbaru diubah dulu (maks 12). */
  siap: KontenRingkas[];
  /** Draft terbaru diubah (maks 6). */
  draft: KontenRingkas[];
  /**
   * Komisi (Rupiah) dari catatan posting, dikelompokkan menurut tanggal posting. `bulanLalu` = tanggal 1 sampai
   * tanggal yang sama bulan lalu. `terisi` = jumlah posting yang komisinya sudah diisi.
   */
  komisi: { bulanIni: number; bulanLalu: number; total: number; terisi: number };
  /** Konten dengan total komisi tertinggi sepanjang waktu (maks 5, hanya yang > 0). */
  palingCuan: (KontenRingkas & { komisi: number })[];
}

/** DELETE /api/konten/:id. `sampah` hanya ada kalau diminta (?sampah=1): hasil memindahkan file ke Sampah Drive. */
export type HasilHapusKonten = { ok: true; sampah?: { dipindah: number; dilewati: number; gagal: number } };

/** DELETE /api/konten/:id/file/:fileId. `sampah` hanya ada kalau diminta (?sampah=1). */
export type HasilLepasFile = { ok: true; sampah?: "dipindah" | "dilewati" | "gagal" };

/** PUT /api/konten/:id. folder: hasil ganti nama folder Drive saat judul berubah (tidak ada = tidak perlu diganti). */
export type HasilUbahKonten = { konten: KontenDetail; folder?: "diganti" | "gagal" };
