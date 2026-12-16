import { describe, expect, it } from "vitest";
import { escapeDriveQuery, namaFolderProduk, nextUploadOffset } from "./drive.ts";

describe("escapeDriveQuery", () => {
  it("escape kutip dan backslash", () => {
    expect(escapeDriveQuery("Kaos Men's")).toBe("Kaos Men\\'s");
    expect(escapeDriveQuery("a\\b")).toBe("a\\\\b");
    expect(escapeDriveQuery("biasa")).toBe("biasa");
  });
});

describe("namaFolderProduk", () => {
  it("rapikan spasi dan batasi panjang", () => {
    expect(namaFolderProduk("  Kaos   Polos \n Hitam ")).toBe("Kaos Polos Hitam");
    expect(namaFolderProduk("x".repeat(150))).toHaveLength(100);
    expect(namaFolderProduk("   ")).toBe("Tanpa nama");
  });
});

describe("nextUploadOffset", () => {
  it("baca header Range", () => {
    expect(nextUploadOffset("bytes=0-8388607")).toBe(8388608);
    expect(nextUploadOffset(null)).toBe(0);
    expect(nextUploadOffset("rusak")).toBe(0);
  });
});
