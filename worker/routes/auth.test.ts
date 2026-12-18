/// <reference path="../../worker-configuration.d.ts" />
import { expect, it } from "vitest";
import app from "../index";

it("login Google selalu menampilkan daftar akun dan meminta refresh token", async () => {
  const env = { DB: {}, GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "rahasia", APP_URL: "https://laci.contoh" };
  const res = await app.request("/api/auth/google/login", {}, env);
  expect(res.status).toBe(302);
  const url = new URL(res.headers.get("Location")!);
  expect(url.searchParams.get("prompt")).toBe("select_account consent");
  expect(url.searchParams.get("access_type")).toBe("offline");
});
