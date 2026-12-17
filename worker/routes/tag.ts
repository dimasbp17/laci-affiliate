import { count, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { kontenTag } from "../db/schema";
import type { AppEnv } from "../types";

export const tagRoutes = new Hono<AppEnv>();

/** Tag yang pernah dipakai beserta jumlah kontennya, paling sering dulu: untuk saran input dan filter. */
tagRoutes.get("/", async (c) => {
  const tag = await c
    .get("db")
    .select({ nama: kontenTag.nama, jumlah: count() })
    .from(kontenTag)
    .where(eq(kontenTag.userId, c.get("user").id))
    .groupBy(kontenTag.nama)
    .orderBy(desc(count()), kontenTag.nama);
  return c.json({ tag });
});
