import { describe, expect, it } from "vitest";
import { rencanaSampah } from "./sampah";

describe("rencanaSampah", () => {
  it("semua file + folder sendiri", () => {
    expect(rencanaSampah(["a", "b"], new Set(), { id: "F", lama: false })).toEqual({ file: ["a", "b"], dilewati: 0, folder: "F" });
  });

  it("file yang dipakai konten lain dilewati, folder tidak dibuang", () => {
    expect(rencanaSampah(["a", "b", "b"], new Set(["b"]), { id: "F", lama: false })).toEqual({ file: ["a"], dilewati: 1, folder: null });
  });

  it("folder lama (bersama, hasil migrasi) tidak pernah dibuang", () => {
    expect(rencanaSampah(["a"], new Set(), { id: "F", lama: true })).toEqual({ file: ["a"], dilewati: 0, folder: null });
  });

  it("tanpa file dan tanpa folder", () => {
    expect(rencanaSampah([], new Set(), { id: null, lama: false })).toEqual({ file: [], dilewati: 0, folder: null });
  });
});
