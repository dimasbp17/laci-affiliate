import { and, asc, eq, getTableColumns } from "drizzle-orm";
import { Hono } from "hono";
import { akunSchema } from "@shared/schemas";
import { akun } from "../db/schema";
import { HttpError, parseId, parseJson } from "../lib/http";
import type { AppEnv } from "../types";

export const akunRoutes = new Hono<AppEnv>();

const { userId: _userId, ...kolom } = getTableColumns(akun);
const akunTidakAda = () => new HttpError(404, "akun_not_found", "Akun tidak ditemukan. Mungkin sudah dihapus.");

akunRoutes.get("/", async (c) => {
  const rows = await c.get("db").select(kolom).from(akun).where(eq(akun.userId, c.get("user").id)).orderBy(asc(akun.namaAkun));
  return c.json({ akun: rows });
});

akunRoutes.post("/", async (c) => {
  const body = await parseJson(c, akunSchema);
  const row = await c
    .get("db")
    .insert(akun)
    .values({ ...body, userId: c.get("user").id })
    .returning(kolom)
    .get();
  return c.json({ akun: row }, 201);
});

akunRoutes.put("/:id", async (c) => {
  const id = parseId(c.req.param("id"), akunTidakAda);
  const body = await parseJson(c, akunSchema);
  const row = await c
    .get("db")
    .update(akun)
    .set(body)
    .where(and(eq(akun.id, id), eq(akun.userId, c.get("user").id)))
    .returning(kolom)
    .get();
  if (!row) throw akunTidakAda();
  return c.json({ akun: row });
});

/** Konten yang memakai akun ini tetap ada, akun_id-nya jadi kosong (foreign key set null). */
akunRoutes.delete("/:id", async (c) => {
  const row = await c
    .get("db")
    .delete(akun)
    .where(and(eq(akun.id, parseId(c.req.param("id"), akunTidakAda)), eq(akun.userId, c.get("user").id)))
    .returning({ id: akun.id })
    .get();
  if (!row) throw akunTidakAda();
  return c.json({ ok: true });
});
