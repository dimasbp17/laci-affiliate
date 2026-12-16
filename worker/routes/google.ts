import { Hono } from "hono";
import { getGoogleAccessToken } from "../lib/google";
import type { AppEnv } from "../types";

export const googleRoutes = new Hono<AppEnv>();

/** Access token Google yang masih berlaku (untuk Google Picker di frontend). */
googleRoutes.get("/token", async (c) => {
  return c.json(await getGoogleAccessToken(c.env, c.get("db"), c.get("user").id));
});
