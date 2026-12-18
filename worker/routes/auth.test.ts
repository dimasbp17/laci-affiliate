/// <reference path="../../worker-configuration.d.ts" />
import { afterEach, describe, expect, it, vi } from "vitest";
import app from "../index";

const env = { DB: {}, GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "rahasia", APP_URL: "https://laci.contoh" };
const DRIVE = "https://www.googleapis.com/auth/drive.file";

afterEach(() => vi.unstubAllGlobals());

it("login Google selalu menampilkan daftar akun dan meminta refresh token", async () => {
  const res = await app.request("/api/auth/google/login", {}, env);
  expect(res.status).toBe(302);
  const url = new URL(res.headers.get("Location")!);
  expect(url.searchParams.get("prompt")).toBe("select_account consent");
  expect(url.searchParams.get("access_type")).toBe("offline");
});

/** Callback dengan endpoint token Google palsu yang memberi `scope`. */
async function callback(scope: string, { ulang = false, query = "code=k&state=s" } = {}) {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, "");
  const idToken = `${b64({ alg: "none" })}.${b64({ sub: "sub-123", email: "a@contoh.test" })}.x`;
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ access_token: "a", refresh_token: "r", expires_in: 3600, token_type: "Bearer", scope, id_token: idToken })),
  );
  const cookie = `laci_oauth_state=s; laci_oauth_verifier=v${ulang ? "; laci_oauth_ulang=1" : ""}`;
  const res = await app.request(`/api/auth/google/callback?${query}`, { headers: { Cookie: cookie } }, env);
  return { res, lokasi: res.headers.get("Location")! };
}

describe("kotak Drive tidak dicentang", () => {
  it("putaran pertama: langsung kembali ke Google untuk akun yang sama, hanya izin yang kurang", async () => {
    const { lokasi, res } = await callback("openid email profile");
    const url = new URL(lokasi);
    expect(url.hostname).toBe("accounts.google.com");
    expect(url.searchParams.get("login_hint")).toBe("sub-123");
    expect(url.searchParams.get("include_granted_scopes")).toBe("true");
    expect(url.searchParams.get("prompt")).toBe("consent");
    expect(res.headers.getSetCookie().some((c) => c.startsWith("laci_oauth_ulang=1"))).toBe(true);
  });

  it("putaran kedua masih tanpa Drive: berhenti di pesan izin_drive", async () => {
    expect((await callback("openid email profile", { ulang: true })).lokasi).toBe("/masuk?error=izin_drive");
  });

  it("batal di layar Google: putaran pertama = batal, putaran kedua = izin_drive", async () => {
    expect((await callback(DRIVE, { query: "error=access_denied" })).lokasi).toBe("/masuk?error=batal");
    expect((await callback(DRIVE, { query: "error=access_denied", ulang: true })).lokasi).toBe("/masuk?error=izin_drive");
  });
});
