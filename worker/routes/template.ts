import { and, asc, eq, getTableColumns } from "drizzle-orm";
import { Hono } from "hono";
import { templateSchema } from "@shared/schemas";
import { templateCaption } from "../db/schema";
import { HttpError, parseId, parseJson } from "../lib/http";
import type { AppEnv } from "../types";

export const templateRoutes = new Hono<AppEnv>();

const { userId: _userId, ...kolom } = getTableColumns(templateCaption);
const templateTidakAda = () => new HttpError(404, "template_not_found", "Template tidak ditemukan. Mungkin sudah dihapus.");

templateRoutes.get("/", async (c) => {
  const rows = await c
    .get("db")
    .select(kolom)
    .from(templateCaption)
    .where(eq(templateCaption.userId, c.get("user").id))
    .orderBy(asc(templateCaption.nama));
  return c.json({ template: rows });
});

templateRoutes.post("/", async (c) => {
  const body = await parseJson(c, templateSchema);
  const row = await c
    .get("db")
    .insert(templateCaption)
    .values({ ...body, userId: c.get("user").id })
    .returning(kolom)
    .get();
  return c.json({ template: row }, 201);
});

templateRoutes.put("/:id", async (c) => {
  const id = parseId(c.req.param("id"), templateTidakAda);
  const body = await parseJson(c, templateSchema);
  const row = await c
    .get("db")
    .update(templateCaption)
    .set({ ...body, updatedAt: new Date() })
    .where(and(eq(templateCaption.id, id), eq(templateCaption.userId, c.get("user").id)))
    .returning(kolom)
    .get();
  if (!row) throw templateTidakAda();
  return c.json({ template: row });
});

templateRoutes.delete("/:id", async (c) => {
  const row = await c
    .get("db")
    .delete(templateCaption)
    .where(and(eq(templateCaption.id, parseId(c.req.param("id"), templateTidakAda)), eq(templateCaption.userId, c.get("user").id)))
    .returning({ id: templateCaption.id })
    .get();
  if (!row) throw templateTidakAda();
  return c.json({ ok: true });
});
