import { describe, expect, it } from "vitest";
import { daftarTag, normalisasiTag, pecahTag } from "./tag.ts";

describe("normalisasiTag", () => {
  it("huruf kecil, tanpa #, spasi rapi", () => {
    expect(normalisasiTag("  #Lampu ")).toBe("lampu");
    expect(normalisasiTag("##Kamar   Tidur")).toBe("kamar tidur");
  });
  it("kosong atau hanya # → null", () => {
    expect(normalisasiTag("   ")).toBeNull();
    expect(normalisasiTag("#")).toBeNull();
  });
  it("dipotong 30 karakter tanpa spasi di ujung", () => {
    expect(normalisasiTag("a".repeat(40))).toHaveLength(30);
    expect(normalisasiTag(`${"a".repeat(29)} b`)).toBe("a".repeat(29));
  });
});

describe("daftarTag & pecahTag", () => {
  it("duplikat digabung, urutan pertama tetap", () => {
    expect(daftarTag(["Lampu", "kamar", "#lampu", " "])).toEqual(["lampu", "kamar"]);
  });
  it("pisah dengan koma dan baris baru", () => {
    expect(pecahTag("lampu, #Kamar Tidur\nmurah,,")).toEqual(["lampu", "kamar tidur", "murah"]);
  });
});
