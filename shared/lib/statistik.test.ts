import { describe, expect, it } from "vitest";
import { hariSamaBulanLalu, hariTeraktif, jumlahRentang, streakPosting } from "./statistik.ts";

const peta = (o: Record<string, number>) => new Map(Object.entries(o));

describe("hariSamaBulanLalu", () => {
  it("tanggal sama, dipotong ke akhir bulan", () => {
    expect(hariSamaBulanLalu("2026-12-16")).toBe("2026-11-16");
    expect(hariSamaBulanLalu("2026-03-31")).toBe("2026-02-28");
    expect(hariSamaBulanLalu("2028-03-31")).toBe("2028-02-29");
    expect(hariSamaBulanLalu("2026-01-15")).toBe("2025-12-15");
  });
});

describe("jumlahRentang", () => {
  it("inklusif di kedua ujung", () => {
    expect(jumlahRentang(peta({ "2026-12-01": 1, "2026-12-07": 2, "2026-12-08": 4 }), "2026-12-01", "2026-12-07")).toBe(3);
  });
});

describe("streakPosting", () => {
  it("berakhir hari ini", () => {
    expect(streakPosting(peta({ "2026-12-14": 1, "2026-12-15": 2, "2026-12-16": 1 }), "2026-12-16")).toBe(3);
  });
  it("belum posting hari ini: hitung dari kemarin", () => {
    expect(streakPosting(peta({ "2026-12-14": 1, "2026-12-15": 1 }), "2026-12-16")).toBe(2);
  });
  it("putus", () => {
    expect(streakPosting(peta({ "2026-12-13": 1, "2026-12-16": 1 }), "2026-12-16")).toBe(1);
    expect(streakPosting(peta({ "2026-12-13": 1 }), "2026-12-16")).toBe(0);
  });
});

describe("hariTeraktif", () => {
  it("hari dengan total terbanyak", () => {
    // 2026-12-18 Jumat, 2026-12-11 Jumat, 2026-12-14 Senin
    expect(hariTeraktif([{ tanggal: "2026-12-18", jumlah: 1 }, { tanggal: "2026-12-11", jumlah: 2 }, { tanggal: "2026-12-14", jumlah: 2 }])).toBe(4);
    expect(hariTeraktif([{ tanggal: "2026-12-14", jumlah: 0 }])).toBeNull();
  });
});
