import { and, count, desc, eq, getTableColumns, inArray, isNull, ne, notExists, sql, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import type { HasilHapusKonten, HasilLepasFile, HasilTempelLink, HasilUbahKonten } from "@shared/api-types";
import { tipeDariMime, tolakUbahStatus, type KontenTipe } from "@shared/konten";
import { KONTEN_PER_HALAMAN, parseKontenQuery } from "@shared/konten-filter";
import { tambahHari, toWIBDate, wibDateToInstant } from "@shared/lib/date";
import { namaFolderKonten, namaFolderProduk } from "@shared/lib/drive";
import {
  kontenCreateSchema,
  kontenFileTambahSchema,
  kontenFileUpdateSchema,
  kontenUpdateSchema,
  komisiSchema,
  postingSchema,
  tempelLinkSchema,
} from "@shared/schemas";
import { MAX_CEK_LINKS, pecahLink, produkLinkAsli } from "@shared/shopee";
import type { Db } from "../db/client";
import { akun, konten, kontenFile, kontenTag, linkProduk, posting } from "../db/schema";
import { buatFolder, driveFile, driveFolder, gantiNama, pindahKeSampah } from "../lib/drive";
import { HttpError, parseId, parseJson } from "../lib/http";
import { resolveSemua } from "../lib/resolve-link";
import { rencanaSampah } from "../lib/sampah";
import type { AppEnv } from "../types";

/*
 * Konten v2 (SPEC.md §4). Date di baris DB menjadi ISO string saat dikirim sebagai JSON, sesuai tipe di
 * shared/api-types.ts (KontenRingkas, KontenDetail, …).
 */
export const kontenRoutes = new Hono<AppEnv>();

export const kontenTidakAda = () => new HttpError(404, "konten_not_found", "Konten tidak ditemukan. Mungkin sudah dihapus.");

/**
 * Subquery berkorelasi menulis tabel luar secara eksplisit: Drizzle tidak memberi nama tabel pada kolom
 * query satu tabel, sehingga "id" polos bisa terikat ke kolom tabel di dalam subquery.
 */
const KONTEN_ID = sql.raw(`"konten"."id"`);
const URUT_THUMB = sql.raw(`order by f.peran = 'jadi' desc, f.created_at, f.id limit 1`);

const kolomRingkas = {
  id: konten.id,
  judul: konten.judul,
  status: konten.status,
  createdAt: konten.createdAt,
  updatedAt: konten.updatedAt,
  // Urutan tag tidak bermakna; diurutkan abjad supaya stabil.
  tag: sql<string>`(select json_group_array(t.nama) from konten_tag t where t.konten_id = ${KONTEN_ID})`.mapWith((v: string) =>
    (JSON.parse(v) as string[]).sort(),
  ),
  thumbId: sql<number | null>`(select f.id from konten_file f where f.konten_id = ${KONTEN_ID} ${URUT_THUMB})`,
  thumbTipe: sql<KontenTipe | null>`(select f.tipe from konten_file f where f.konten_id = ${KONTEN_ID} ${URUT_THUMB})`,
  jumlahFile: sql<number>`(select count(*) from konten_file f where f.konten_id = ${KONTEN_ID})`,
  jumlahLink: sql<number>`(select count(*) from link_produk l where l.konten_id = ${KONTEN_ID})`,
  postingTanggal: posting.tanggalPosting,
  postingPlatform: posting.platform,
  postingAkun: akun.namaAkun,
};

/** Konten untuk daftar/antrian (bentuk KontenRingkas setelah keRingkas), belum difilter: tambahkan .where() dengan user_id. */
export const selectRingkas = (db: Db) =>
  db
    .select(kolomRingkas)
    .from(konten)
    .leftJoin(
      posting,
      eq(posting.id, sql`(select p.id from posting p where p.konten_id = ${KONTEN_ID} order by p.tanggal_posting desc, p.id desc limit 1)`),
    )
    .leftJoin(akun, eq(akun.id, posting.akunId));

type BarisRingkas = Awaited<ReturnType<ReturnType<typeof selectRingkas>["all"]>>[number];
export const keRingkas = ({ thumbId, thumbTipe, postingTanggal, postingPlatform, postingAkun, ...k }: BarisRingkas) => ({
  ...k,
  thumb: thumbId === null ? null : { id: thumbId, tipe: thumbTipe! },
  postingTerakhir: postingTanggal ? { tanggal: postingTanggal, platform: postingPlatform, akunNama: postingAkun } : null,
});

const { userId: _u1, folderLama: _f, ...kolomKonten } = getTableColumns(konten);
const { userId: _u2, kontenId: _k1, ...kolomFile } = getTableColumns(kontenFile);
const { userId: _u3, kontenId: _k2, ...kolomLinkDasar } = getTableColumns(linkProduk);
const kolomLink = {
  ...kolomLinkDasar,
  dipakaiLain: sql<number>`(select count(distinct l2.konten_id) from link_produk l2 where l2.user_id = "link_produk"."user_id" and l2.item_id = "link_produk"."item_id" and l2.shop_id = "link_produk"."shop_id" and l2.konten_id != "link_produk"."konten_id")`,
};

const milikKonten = (id: number, userId: number) => and(eq(konten.id, id), eq(konten.userId, userId));

async function ambilKonten(db: Db, id: number, userId: number) {
  const row = await db.select().from(konten).where(milikKonten(id, userId)).get();
  if (!row) throw kontenTidakAda();
  return row;
}

/** Konten lengkap untuk halaman detail. */
async function ambilDetail(db: Db, id: number, userId: number) {
  const [[k], tag, file, link, riwayat] = await db.batch([
    db.select(kolomKonten).from(konten).where(milikKonten(id, userId)),
    db
      .select({ nama: kontenTag.nama })
      .from(kontenTag)
      .where(and(eq(kontenTag.kontenId, id), eq(kontenTag.userId, userId)))
      .orderBy(kontenTag.nama),
    db
      .select(kolomFile)
      .from(kontenFile)
      .where(and(eq(kontenFile.kontenId, id), eq(kontenFile.userId, userId)))
      .orderBy(sql`${kontenFile.peran} = 'jadi' desc`, kontenFile.createdAt, kontenFile.id),
    db
      .select(kolomLink)
      .from(linkProduk)
      .where(and(eq(linkProduk.kontenId, id), eq(linkProduk.userId, userId)))
      .orderBy(linkProduk.createdAt, linkProduk.id),
    db
      .select({
        id: posting.id,
        akunId: posting.akunId,
        akunNama: akun.namaAkun,
        platform: posting.platform,
        tanggalPosting: posting.tanggalPosting,
        komisi: posting.komisi,
        createdAt: posting.createdAt,
      })
      .from(posting)
      .leftJoin(akun, eq(akun.id, posting.akunId))
      .where(and(eq(posting.kontenId, id), eq(posting.userId, userId)))
      .orderBy(desc(posting.tanggalPosting), desc(posting.id)),
  ]);
  if (!k) throw kontenTidakAda();
  return { ...k, tag: tag.map((t) => t.nama), file, link, posting: riwayat };
}

const detil = async (db: Db, id: number, userId: number) => ({ konten: await ambilDetail(db, id, userId) });

/** Unix detik untuk dibandingkan dengan kolom timestamp di SQL mentah. */
const unix = (tanggalWib: string) => Math.floor(wibDateToInstant(tanggalWib).getTime() / 1000);

/* ---------- Konten ---------- */

/** Daftar konten per halaman, terbaru dibuat dulu. Filter platform/akun/tanggal menyaring lewat catatan posting. */
kontenRoutes.get("/", async (c) => {
  const q = parseKontenQuery(c.req.query());
  const db = c.get("db");
  const milikUser = eq(konten.userId, c.get("user").id);
  const syarat: SQL[] = [milikUser];
  // shortcut: lower() SQLite hanya ASCII, jadi huruf besar non-latin di judul tidak cocok; ganti ke kolom judul_cari kalau perlu.
  if (q.cari) syarat.push(sql`instr(lower(${konten.judul}), ${q.cari.toLowerCase()}) > 0`);
  if (q.tag) syarat.push(sql`exists (select 1 from konten_tag t where t.konten_id = ${KONTEN_ID} and t.nama = ${q.tag})`);
  if (q.status !== "semua") syarat.push(eq(konten.status, q.status));
  const syaratPosting: SQL[] = [];
  if (q.platform !== "semua") syaratPosting.push(sql`p.platform = ${q.platform}`);
  if (q.akun) syaratPosting.push(sql`p.akun_id = ${q.akun}`);
  if (q.dari) syaratPosting.push(sql`p.tanggal_posting >= ${unix(q.dari)}`);
  if (q.sampai) syaratPosting.push(sql`p.tanggal_posting < ${unix(tambahHari(q.sampai, 1))}`);
  if (syaratPosting.length) {
    syarat.push(sql`exists (select 1 from posting p where p.konten_id = ${KONTEN_ID} and ${sql.join(syaratPosting, sql` and `)})`);
  }
  const where = and(...syarat);

  const [rows, [n]] = await db.batch([
    selectRingkas(db)
      .where(where)
      .orderBy(desc(konten.createdAt), desc(konten.id))
      .limit(KONTEN_PER_HALAMAN)
      .offset((q.halaman - 1) * KONTEN_PER_HALAMAN),
    // Dua hitungan dalam satu kali baca konten pengguna (D1 menagih per baris dibaca).
    db
      .select({ semua: count(), cocok: sql<number>`coalesce(sum(case when ${where} then 1 else 0 end), 0)`.mapWith(Number) })
      .from(konten)
      .where(milikUser),
  ]);
  return c.json({ konten: rows.map(keRingkas), total: n?.cocok ?? 0, totalSemua: n?.semua ?? 0, perHalaman: KONTEN_PER_HALAMAN });
});

kontenRoutes.post("/", async (c) => {
  const { judul, tag } = await parseJson(c, kontenCreateSchema);
  const db = c.get("db");
  const userId = c.get("user").id;
  // Satu batch supaya konten tidak tersimpan tanpa tag kalau insert tag gagal. Di dalam batch, konten terbaru
  // milik pengguna ini adalah yang baru saja dibuat.
  const idBaru = sql<number>`(select max(${konten.id}) from ${konten} where ${konten.userId} = ${userId})`;
  const [[{ id }]] = await db.batch([
    db.insert(konten).values({ userId, judul }).returning({ id: konten.id }),
    ...tag.map((nama) => db.insert(kontenTag).values({ kontenId: idBaru, userId, nama })),
  ]);
  return c.json(await detil(db, id, userId), 201);
});

kontenRoutes.get("/:id", async (c) => c.json(await detil(c.get("db"), parseId(c.req.param("id"), kontenTidakAda), c.get("user").id)));

/**
 * Ubah judul, status (draft/siap), caption, hashtag, dan tag (diganti seluruhnya). Judul berubah → folder konten di
 * Drive ikut diganti namanya (kecuali folder bersama hasil migrasi v1). Gagal di Drive tidak membatalkan simpan,
 * hanya dilaporkan lewat `folder: "gagal"`.
 */
kontenRoutes.put("/:id", async (c) => {
  const id = parseId(c.req.param("id"), kontenTidakAda);
  const { tag, ...body } = await parseJson(c, kontenUpdateSchema);
  const db = c.get("db");
  const userId = c.get("user").id;
  const [[k], [p]] = await db.batch([
    db
      .select({ judul: konten.judul, folderId: konten.gdriveFolderId, folderLama: konten.folderLama, createdAt: konten.createdAt })
      .from(konten)
      .where(milikKonten(id, userId)),
    db
      .select({ n: count() })
      .from(posting)
      .where(and(eq(posting.kontenId, id), eq(posting.userId, userId))),
  ]);
  if (!k) throw kontenTidakAda();
  const tolak = tolakUbahStatus(body.status, (p?.n ?? 0) > 0);
  if (tolak) throw new HttpError(400, "validation", tolak);

  await db.batch([
    db
      .update(konten)
      .set({ ...body, updatedAt: new Date() })
      .where(milikKonten(id, userId)),
    db.delete(kontenTag).where(and(eq(kontenTag.kontenId, id), eq(kontenTag.userId, userId))),
    ...tag.map((nama) => db.insert(kontenTag).values({ kontenId: id, userId, nama })),
  ]);

  let folder: HasilUbahKonten["folder"];
  if (k.folderId && !k.folderLama && namaFolderKonten(body.judul, k.createdAt) !== namaFolderKonten(k.judul, k.createdAt)) {
    folder = await gantiNama(c.env, db, userId, k.folderId, namaFolderKonten(body.judul, k.createdAt)).then(
      () => "diganti" as const,
      // Folder sudah dihapus dari Drive: dibuat ulang dengan nama baru saat upload berikutnya.
      (e: unknown) => (e instanceof HttpError && e.code === "drive_not_found" ? undefined : ("gagal" as const)),
    );
  }
  return c.json({ ...(await detil(db, id, userId)), folder });
});

/** File, tag, link, dan posting ikut terhapus lewat foreign key. File di Google Drive tidak disentuh. */
/**
 * Hapus konten. Dengan ?sampah=1 file-nya (dan folder konten) juga dipindahkan ke Sampah Drive setelah catatan
 * dihapus; gagal di Drive tidak membatalkan penghapusan, hanya dilaporkan.
 * shortcut: file dibuang satu per satu dalam request ini; konten dengan puluhan file bisa mendekati batas subrequest Worker.
 */
kontenRoutes.delete("/:id", async (c) => {
  const db = c.get("db");
  const userId = c.get("user").id;
  const id = parseId(c.req.param("id"), kontenTidakAda);
  const k = await ambilKonten(db, id, userId);

  let rencana: ReturnType<typeof rencanaSampah> | null = null;
  if (c.req.query("sampah") === "1") {
    const ids = (await db.select({ f: kontenFile.gdriveFileId }).from(kontenFile).where(and(eq(kontenFile.kontenId, id), eq(kontenFile.userId, userId))).all()).map((r) => r.f);
    const lain = new Set<string>();
    // D1 maksimal 100 parameter per query.
    for (let i = 0; i < ids.length; i += 90) {
      const rows = await db
        .select({ f: kontenFile.gdriveFileId })
        .from(kontenFile)
        .where(and(eq(kontenFile.userId, userId), ne(kontenFile.kontenId, id), inArray(kontenFile.gdriveFileId, ids.slice(i, i + 90))))
        .all();
      for (const r of rows) lain.add(r.f);
    }
    rencana = rencanaSampah(ids, lain, { id: k.gdriveFolderId, lama: k.folderLama });
  }

  await db.delete(konten).where(milikKonten(id, userId));
  if (!rencana) return c.json({ ok: true } satisfies HasilHapusKonten);

  // Berurutan, bukan paralel: tiap panggilan bisa memperbarui token Google.
  let dipindah = 0;
  let gagal = 0;
  for (const f of rencana.file) {
    try {
      await pindahKeSampah(c.env, db, userId, f);
      dipindah++;
    } catch (e) {
      // File yang sudah tidak ada di Drive tidak dihitung gagal.
      if (!(e instanceof HttpError && e.code === "drive_not_found")) gagal++;
    }
  }
  if (rencana.folder) await pindahKeSampah(c.env, db, userId, rencana.folder).catch(() => {});
  return c.json({ ok: true, sampah: { dipindah, dilewati: rencana.dilewati, gagal } } satisfies HasilHapusKonten);
});

/* ---------- Folder & file Drive ---------- */

/**
 * Folder tujuan upload: Laci/<YYYY-MM> <judul> (konten hasil migrasi v1: Laci/<nama produk>), ?peran=mentah untuk
 * subfolder mentah/. ID folder disimpan, jadi mengganti judul tidak memecah folder.
 * shortcut: dua upload pertama yang mulai bersamaan bisa membuat dua folder (yang tersimpan menang); kunci di DB kalau itu terjadi.
 */
kontenRoutes.post("/:id/folder", async (c) => {
  const db = c.get("db");
  const userId = c.get("user").id;
  const k = await ambilKonten(db, parseId(c.req.param("id"), kontenTidakAda), userId);

  let folderId = k.gdriveFolderId;
  if (folderId) {
    // Folder yang dihapus atau dibuang ke Sampah dibuat ulang: upload ke sana akan hilang saat Sampah dikosongkan.
    const masihAda = await driveFile<{ trashed?: boolean }>(c.env, db, userId, folderId, "trashed").then(
      (r) => !r.data.trashed,
      (e: unknown) => {
        if (e instanceof HttpError && e.code === "drive_not_found") return false;
        throw e;
      },
    );
    if (!masihAda) folderId = null;
  }
  if (!folderId) {
    const root = await driveFolder(c.env, db, userId, "Laci", "root");
    folderId = k.folderLama
      ? // shortcut: folder v1 dicari lewat nama produk = judul; kalau judul sudah diganti sebelum upload pertama, dibuat folder baru.
        await driveFolder(c.env, db, userId, namaFolderProduk(k.judul), root)
      : await buatFolder(c.env, db, userId, namaFolderKonten(k.judul, k.createdAt), root);
    await db.update(konten).set({ gdriveFolderId: folderId }).where(milikKonten(k.id, userId));
  }
  if (c.req.query("peran") === "mentah") folderId = await driveFolder(c.env, db, userId, "mentah", folderId);
  return c.json({ folderId });
});

/** Catat file hasil upload / pilihan Google Picker. File yang sudah tercatat di konten ini dilewati. */
kontenRoutes.post("/:id/file", async (c) => {
  const db = c.get("db");
  const userId = c.get("user").id;
  const id = parseId(c.req.param("id"), kontenTidakAda);
  const { peran, files } = await parseJson(c, kontenFileTambahSchema);
  await ambilKonten(db, id, userId);
  const [, ...hasil] = await db.batch([
    db.update(konten).set({ updatedAt: new Date() }).where(milikKonten(id, userId)),
    ...files.map((f) =>
      db
        .insert(kontenFile)
        .values({ ...f, userId, kontenId: id, peran, tipe: tipeDariMime(f.mimeType)! })
        .onConflictDoNothing()
        .returning({ id: kontenFile.id }),
    ),
  ]);
  return c.json({ ditambah: hasil.flat().length }, 201);
});

const fileTidakAda = () => new HttpError(404, "file_not_found", "File tidak ditemukan di konten ini. Mungkin sudah dilepas.");
const milikFile = (p: { id: string; fileId: string }, userId: number) =>
  and(eq(kontenFile.id, parseId(p.fileId, fileTidakAda)), eq(kontenFile.kontenId, parseId(p.id, kontenTidakAda)), eq(kontenFile.userId, userId));

kontenRoutes.patch("/:id/file/:fileId", async (c) => {
  const { peran } = await parseJson(c, kontenFileUpdateSchema);
  const row = await c
    .get("db")
    .update(kontenFile)
    .set({ peran })
    .where(milikFile(c.req.param(), c.get("user").id))
    .returning(kolomFile)
    .get();
  if (!row) throw fileTidakAda();
  return c.json({ file: row });
});

/** Lepas file dari konten; file di Google Drive tidak disentuh. */
/**
 * Lepas file dari konten. Dengan ?sampah=1 file-nya juga dipindah ke Sampah Drive, kecuali masih dipakai
 * konten lain (aturan sama dengan hapus konten, `rencanaSampah`). Gagal di Drive tidak membatalkan pelepasan.
 */
kontenRoutes.delete("/:id/file/:fileId", async (c) => {
  const db = c.get("db");
  const userId = c.get("user").id;
  const row = await db.delete(kontenFile).where(milikFile(c.req.param(), userId)).returning({ f: kontenFile.gdriveFileId }).get();
  if (!row) throw fileTidakAda();
  if (c.req.query("sampah") !== "1") return c.json({ ok: true } satisfies HasilLepasFile);

  const lain = await db
    .select({ f: kontenFile.gdriveFileId })
    .from(kontenFile)
    .where(and(eq(kontenFile.userId, userId), eq(kontenFile.gdriveFileId, row.f)))
    .limit(1)
    .all();
  const rencana = rencanaSampah([row.f], new Set(lain.map((r) => r.f)), { id: null, lama: false });
  if (!rencana.file.length) return c.json({ ok: true, sampah: "dilewati" } satisfies HasilLepasFile);
  try {
    await pindahKeSampah(c.env, db, userId, row.f);
  } catch (e) {
    // Sudah tidak ada di Drive = tidak ada yang perlu dibuang.
    if (!(e instanceof HttpError && e.code === "drive_not_found")) return c.json({ ok: true, sampah: "gagal" } satisfies HasilLepasFile);
  }
  return c.json({ ok: true, sampah: "dipindah" } satisfies HasilLepasFile);
});

/* ---------- Link produk ---------- */

/**
 * Tempel link (satu per baris) ke konten. Link di-resolve seperti v1; yang tidak valid dikembalikan dengan
 * alasannya, yang valid disimpan, produk yang sudah tertempel di konten ini dilewati.
 */
async function tempelLink(db: Db, userId: number, kontenId: number, links: string[]): Promise<HasilTempelLink> {
  if (links.length > MAX_CEK_LINKS) {
    throw new HttpError(400, "validation", `Maksimal ${MAX_CEK_LINKS} link sekali tempel (kamu menempel ${links.length})`);
  }
  const resolved = await resolveSemua(links);
  const tidakValid: HasilTempelLink["tidakValid"] = [];
  const valid = new Map<string, { link: string; shopId: string; itemId: string }>();
  links.forEach((link, i) => {
    const r = resolved[i]!;
    if (!r.ok) tidakValid.push({ link, alasan: r.alasan });
    else if (!valid.has(`${r.shopId}.${r.itemId}`)) valid.set(`${r.shopId}.${r.itemId}`, { link, shopId: r.shopId, itemId: r.itemId });
  });

  const queries = [...valid.values()].map((v) =>
    db
      .insert(linkProduk)
      .values({ ...v, userId, kontenId, linkAsli: produkLinkAsli(v) })
      .onConflictDoNothing()
      .returning({ id: linkProduk.id }),
  );
  const ids = queries.length ? (await db.batch(queries as [(typeof queries)[number], ...typeof queries])).flat().map((r) => r.id) : [];
  const ditambah = ids.length
    ? await db
        .select(kolomLink)
        .from(linkProduk)
        .where(and(eq(linkProduk.userId, userId), inArray(linkProduk.id, ids)))
        .orderBy(linkProduk.id)
    : [];
  return { ditambah: ditambah as unknown as HasilTempelLink["ditambah"], dilewati: valid.size - ids.length, tidakValid };
}

kontenRoutes.post("/:id/link", async (c) => {
  const db = c.get("db");
  const userId = c.get("user").id;
  const id = parseId(c.req.param("id"), kontenTidakAda);
  const links = pecahLink((await parseJson(c, tempelLinkSchema)).teks);
  if (links.length === 0) throw new HttpError(400, "validation", "Tempel minimal satu link Shopee");
  await ambilKonten(db, id, userId);
  const hasil = await tempelLink(db, userId, id, links);
  return c.json(hasil, hasil.ditambah.length ? 201 : 200);
});

kontenRoutes.delete("/:id/link/:linkId", async (c) => {
  const linkTidakAda = () => new HttpError(404, "link_not_found", "Link tidak ditemukan di konten ini. Mungkin sudah dihapus.");
  const row = await c
    .get("db")
    .delete(linkProduk)
    .where(
      and(
        eq(linkProduk.id, parseId(c.req.param("linkId"), linkTidakAda)),
        eq(linkProduk.kontenId, parseId(c.req.param("id"), kontenTidakAda)),
        eq(linkProduk.userId, c.get("user").id),
      ),
    )
    .returning({ id: linkProduk.id })
    .get();
  if (!row) throw linkTidakAda();
  return c.json({ ok: true });
});

/* ---------- Posting ---------- */

/**
 * Catat posting (akun/platform/tanggal), opsional sekaligus tempel link produk. Status konten jadi "diposting".
 * Posting dengan akun, platform, dan tanggal yang sama dengan catatan lama digabung, tidak dicatat dua kali.
 */
kontenRoutes.post("/:id/posting", async (c) => {
  const db = c.get("db");
  const userId = c.get("user").id;
  const id = parseId(c.req.param("id"), kontenTidakAda);
  const body = await parseJson(c, postingSchema);
  const links = pecahLink(body.teksLink);
  await ambilKonten(db, id, userId);

  let platform = body.platform;
  if (body.akunId !== null) {
    const a = await db
      .select({ platform: akun.platform })
      .from(akun)
      .where(and(eq(akun.id, body.akunId), eq(akun.userId, userId)))
      .get();
    if (!a) throw new HttpError(400, "validation", "Akun tidak ditemukan. Pilih akun lain.");
    platform = a.platform;
  }
  if (!platform) throw new HttpError(400, "validation", "Pilih akun atau platform tempat konten ini diposting");
  const baru = { akunId: body.akunId, platform, tanggalPosting: wibDateToInstant(body.tanggalPosting ?? toWIBDate()) };

  // Link dulu: kalau ditolak (kebanyakan), posting belum tercatat dan pengguna tinggal mengulang.
  const link = links.length ? await tempelLink(db, userId, id, links) : null;
  // Cek "sudah ada" dan insert dalam satu statement, supaya dua kirim yang hampir bersamaan tidak mencatat dua kali.
  const sama = db
    .select({ x: sql`1` })
    .from(posting)
    .where(
      and(
        eq(posting.kontenId, id),
        eq(posting.userId, userId),
        baru.akunId === null ? isNull(posting.akunId) : eq(posting.akunId, baru.akunId),
        eq(posting.platform, baru.platform),
        eq(posting.tanggalPosting, baru.tanggalPosting),
      ),
    );
  const [masuk] = await db.batch([
    db
      .insert(posting)
      .select(
        db
          .select({
            id: sql`null`.as("id"),
            userId: konten.userId,
            kontenId: konten.id,
            akunId: sql`${baru.akunId}`.as("akun_id"),
            platform: sql`${baru.platform}`.as("platform"),
            tanggalPosting: sql`${Math.floor(baru.tanggalPosting.getTime() / 1000)}`.as("tanggal_posting"),
            komisi: sql`null`.as("komisi"),
            createdAt: sql`unixepoch()`.as("created_at"),
          })
          .from(konten)
          .where(and(milikKonten(id, userId), notExists(sama))),
      )
      .returning({ id: posting.id }),
    db.update(konten).set({ status: "diposting", updatedAt: new Date() }).where(milikKonten(id, userId)),
  ]);
  const digabung = masuk.length === 0;
  return c.json({ ...(await detil(db, id, userId)), digabung, link }, digabung ? 200 : 201);
});

/** Hapus catatan posting. Kalau tidak ada posting tersisa, konten kembali "siap". */
const postingTidakAda = () => new HttpError(404, "posting_not_found", "Catatan posting tidak ditemukan. Mungkin sudah dihapus.");

/** Isi atau kosongkan komisi satu posting. */
kontenRoutes.patch("/:id/posting/:postingId", async (c) => {
  const db = c.get("db");
  const userId = c.get("user").id;
  const id = parseId(c.req.param("id"), kontenTidakAda);
  const postingId = parseId(c.req.param("postingId"), postingTidakAda);
  const { komisi } = await parseJson(c, komisiSchema);
  const row = await db
    .update(posting)
    .set({ komisi })
    .where(and(eq(posting.id, postingId), eq(posting.kontenId, id), eq(posting.userId, userId)))
    .returning({ id: posting.id })
    .get();
  if (!row) throw postingTidakAda();
  return c.json(await detil(db, id, userId));
});

kontenRoutes.delete("/:id/posting/:postingId", async (c) => {
  const db = c.get("db");
  const userId = c.get("user").id;
  const id = parseId(c.req.param("id"), kontenTidakAda);
  const postingId = parseId(c.req.param("postingId"), postingTidakAda);
  const [hapus] = await db.batch([
    db
      .delete(posting)
      .where(and(eq(posting.id, postingId), eq(posting.kontenId, id), eq(posting.userId, userId)))
      .returning({ id: posting.id }),
    db
      .update(konten)
      .set({ status: "siap", updatedAt: new Date() })
      .where(
        and(milikKonten(id, userId), eq(konten.status, "diposting"), sql`not exists (select 1 from posting p where p.konten_id = ${KONTEN_ID})`),
      ),
  ]);
  if (!hapus.length) throw postingTidakAda();
  return c.json(await detil(db, id, userId));
});
