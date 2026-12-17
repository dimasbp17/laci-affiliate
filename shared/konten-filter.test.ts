import { describe, expect, it } from "vitest";
import { jumlahHalaman, parseKontenQuery } from "./konten-filter.ts";

const DEFAULT = { cari: "", tag: "", status: "semua", platform: "semua", akun: null, dari: "", sampai: "", halaman: 1 };

describe("parseKontenQuery", () => {
  it("default kalau kosong", () => expect(parseKontenQuery({})).toEqual(DEFAULT));
  it("membaca nilai valid", () =>
    expect(
      parseKontenQuery({
        cari: " lampu ",
        tag: "Lampu",
        status: "siap",
        platform: "tiktok",
        akun: "3",
        dari: "2026-12-01",
        sampai: "2026-12-31",
        halaman: "2",
      }),
    ).toEqual({ cari: "lampu", tag: "lampu", status: "siap", platform: "tiktok", akun: 3, dari: "2026-12-01", sampai: "2026-12-31", halaman: 2 }));
  it("nilai rusak jatuh ke default", () =>
    expect(parseKontenQuery({ status: "ngawur", platform: "youtube", akun: "abc", dari: "kemarin", halaman: "-1" })).toEqual(DEFAULT));
});

describe("jumlahHalaman", () => {
  it("minimal satu, pembulatan ke atas", () => {
    expect(jumlahHalaman(0)).toBe(1);
    expect(jumlahHalaman(21)).toBe(2);
  });
});
