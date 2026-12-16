import { describe, expect, it } from "vitest";
import { decrypt, encrypt, importEncKey, randomToken, sha256Hex } from "./crypto";

const KEY_B64 = Buffer.alloc(32, 7).toString("base64");

describe("AES-GCM token", () => {
  it("enkripsi lalu dekripsi kembali ke teks asli, IV selalu beda", async () => {
    const key = await importEncKey(KEY_B64);
    const a = await encrypt(key, "1//refresh-token");
    const b = await encrypt(key, "1//refresh-token");
    expect(a).not.toBe(b);
    expect(await decrypt(key, a)).toBe("1//refresh-token");
  });

  it("menolak data yang dirusak atau kunci yang salah", async () => {
    const key = await importEncKey(KEY_B64);
    const other = await importEncKey(Buffer.alloc(32, 9).toString("base64"));
    const enc = await encrypt(key, "rahasia");
    const [iv, ct] = enc.split(".");
    const tampered = `${iv}.${ct!.slice(0, -2)}${ct!.endsWith("A") ? "B" : "A"}A`;
    await expect(decrypt(key, tampered)).rejects.toThrow();
    await expect(decrypt(other, enc)).rejects.toThrow();
  });

  it("menolak kunci yang bukan 32 byte", async () => {
    await expect(importEncKey(Buffer.alloc(16).toString("base64"))).rejects.toThrow(/32 byte/);
  });
});

describe("token sesi", () => {
  it("acak 32 byte & hash hex 64 karakter", async () => {
    expect(randomToken()).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});
