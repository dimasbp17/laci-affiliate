import { describe, expect, it } from "vitest";
import { postingSama, tolakUbahStatus } from "./konten.ts";

describe("tolakUbahStatus", () => {
  it("tanpa posting: draft/siap boleh, diposting ditolak", () => {
    expect(tolakUbahStatus("draft", false)).toBeNull();
    expect(tolakUbahStatus("siap", false)).toBeNull();
    expect(tolakUbahStatus("diposting", false)).toMatch(/Tandai diposting/);
  });
  it("sudah ada posting: hanya diposting", () => {
    expect(tolakUbahStatus("diposting", true)).toBeNull();
    expect(tolakUbahStatus("siap", true)).toMatch(/Hapus catatan postingnya/);
  });
});

describe("postingSama", () => {
  const p = { akunId: 1, platform: "tiktok" as const, tanggalPosting: new Date("2026-12-17T00:00:00+07:00") };
  it("akun, platform, tanggal sama → digabung", () => expect(postingSama(p, { ...p, tanggalPosting: new Date(p.tanggalPosting) })).toBe(true));
  it("salah satu beda → posting terpisah", () => {
    expect(postingSama(p, { ...p, akunId: null })).toBe(false);
    expect(postingSama(p, { ...p, platform: "instagram" })).toBe(false);
    expect(postingSama(p, { ...p, tanggalPosting: new Date("2026-12-18T00:00:00+07:00") })).toBe(false);
  });
});
