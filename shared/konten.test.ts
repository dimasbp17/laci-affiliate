import { describe, expect, it } from "vitest";
import { tolakUbahStatus } from "./konten.ts";

describe("tolakUbahStatus", () => {
  it("tanpa posting: draft/siap boleh, diposting ditolak", () => {
    expect(tolakUbahStatus("draft", false)).toBeNull();
    expect(tolakUbahStatus("siap", false)).toBeNull();
    expect(tolakUbahStatus("diposting", false)).toMatch(/Pilih Diposting/);
  });
  it("sudah ada posting: hanya diposting", () => {
    expect(tolakUbahStatus("diposting", true)).toBeNull();
    expect(tolakUbahStatus("siap", true)).toMatch(/Hapus catatan postingnya/);
  });
});
