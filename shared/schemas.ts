import { z } from "zod";
import { FILE_PERAN, KONTEN_STATUS, PLATFORMS } from "./konten.ts";
import { MAX_CEK_LINKS } from "./shopee.ts";
import { daftarTag, MAX_TAG } from "./tag.ts";

/** Skema zod bersama: validasi server (worker) dan form (src). */

export { MAX_CEK_LINKS };

/** Teks opsional: kosong / spasi saja → null. */
const teksOpsional = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} maksimal ${max} karakter`)
    .nullish()
    .transform((v) => v || null);

export const akunSchema = z.object({
  namaAkun: z.string().trim().min(1, "Isi nama akun").max(60, "Nama akun maksimal 60 karakter"),
  platform: z.enum(PLATFORMS, { error: "Pilih platform" }),
});

export const templateSchema = z.object({
  nama: z.string().trim().min(1, "Isi nama template").max(60, "Nama template maksimal 60 karakter"),
  isi: z.string().trim().min(1, "Isi template masih kosong").max(2200, "Isi template maksimal 2200 karakter"),
});
export type TemplateInput = z.input<typeof templateSchema>;

export type AkunInput = z.input<typeof akunSchema>;

/* ---------- Konten v2 ---------- */

const judul = z.string().trim().min(1, "Isi judul konten").max(120, "Judul maksimal 120 karakter");

/** Tag dinormalisasi dulu (huruf kecil, tanpa #, tanpa duplikat), baru dihitung batasnya. */
const tag = z
  .array(z.string().max(100))
  .max(50)
  .transform(daftarTag)
  .pipe(z.array(z.string()).max(MAX_TAG, `Maksimal ${MAX_TAG} tag`));

export const kontenCreateSchema = z.object({ judul, tag: tag.default([]) });

export const kontenUpdateSchema = z.object({
  judul,
  status: z.enum(KONTEN_STATUS, { error: "Status konten tidak valid" }),
  caption: teksOpsional(2200, "Caption"),
  hashtag: teksOpsional(500, "Hashtag"),
  tag,
});

/** File hasil upload atau pilihan Google Picker. */
export const kontenFileTambahSchema = z.object({
  peran: z.enum(FILE_PERAN, { error: "Peran file tidak valid" }).default("jadi"),
  files: z
    .array(
      z.object({
        gdriveFileId: z.string().regex(/^[\w-]{10,200}$/, "ID file Drive tidak valid"),
        namaFile: z.string().trim().min(1).max(300),
        mimeType: z.string().regex(/^(video|image)\//, "Hanya video atau foto yang bisa ditambahkan"),
      }),
    )
    .min(1)
    .max(MAX_CEK_LINKS, `Maksimal ${MAX_CEK_LINKS} file sekali tambah`),
});

export const kontenFileUpdateSchema = z.object({ peran: z.enum(FILE_PERAN, { error: "Peran file tidak valid" }) });

/** Textarea tempel link, dipecah per baris di server. */
export const tempelLinkSchema = z.object({ teks: z.string().max(50_000, "Teks terlalu panjang") });

export const postingSchema = z.object({
  /** Akun posting; kalau diisi, platform mengikuti akun. */
  akunId: z.number().int().positive().nullable().default(null),
  platform: z.enum(PLATFORMS, { error: "Pilih platform" }).nullable().default(null),
  /** Tanggal kalender WIB "YYYY-MM-DD"; kosong = hari ini. */
  tanggalPosting: z.iso.date("Tanggal posting tidak valid").nullable().default(null),
  /** Link produk yang ditempel saat posting (opsional), satu per baris. */
  teksLink: z.string().max(50_000, "Teks terlalu panjang").default(""),
});

/** Komisi satu posting dalam Rupiah bulat; null = kosongkan. */
export const komisiSchema = z.object({
  komisi: z
    .number({ error: "Komisi harus angka" })
    .int("Komisi harus Rupiah bulat")
    .min(0, "Komisi tidak boleh minus")
    .max(1_000_000_000_000, "Komisi terlalu besar")
    .nullable(),
});

export type KontenCreateInput = z.input<typeof kontenCreateSchema>;
export type KontenUpdateInput = z.input<typeof kontenUpdateSchema>;
export type KontenFileTambahInput = z.input<typeof kontenFileTambahSchema>;
export type PostingInput = z.input<typeof postingSchema>;
