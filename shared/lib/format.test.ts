import { describe, expect, it } from "vitest";
import { awalBulan, awalMinggu, deretHari, formatTanggal, formatTanggalRelatif, tambahHari, toWIBDate, wibDateToInstant } from "./date.ts";
import { formatRupiah, parseRupiahInput } from "./money.ts";

describe("uang", () => {
  it("format Rupiah tanpa spasi & desimal", () => {
    expect(formatRupiah(45000)).toBe("Rp45.000");
    expect(formatRupiah(0)).toBe("Rp0");
    expect(formatRupiah(1250000)).toBe("Rp1.250.000");
  });
  it("parse input bebas", () => {
    expect(parseRupiahInput("Rp45.000")).toBe(45000);
    expect(parseRupiahInput(" 12 500 ")).toBe(12500);
    expect(parseRupiahInput("")).toBeNull();
    expect(parseRupiahInput("abc")).toBeNull();
    expect(parseRupiahInput("99999999999999999999")).toBeNull();
  });
});

describe("tanggal WIB", () => {
  // 16 Des 2026 10.00 WIB
  const now = new Date("2026-12-16T03:00:00Z");
  it("aritmetika tanggal kalender", () => {
    expect(tambahHari("2026-12-31", 1)).toBe("2027-01-01");
    expect(tambahHari("2026-03-01", -1)).toBe("2026-02-28");
    expect(awalMinggu("2026-12-16")).toBe("2026-12-14"); // Rabu → Senin
    expect(awalMinggu("2026-12-14")).toBe("2026-12-14"); // Senin
    expect(awalMinggu("2026-12-20")).toBe("2026-12-14"); // Minggu
    expect(awalBulan("2026-12-16")).toBe("2026-12-01");
    const d = deretHari("2026-12-16", 30);
    expect(d).toHaveLength(30);
    expect(d[0]).toBe("2026-11-17");
    expect(d[29]).toBe("2026-12-16");
  });
  it("tanggal kalender WIB bolak-balik", () => {
    expect(toWIBDate(new Date("2026-12-15T18:00:00Z"))).toBe("2026-12-16");
    expect(wibDateToInstant("2026-12-16").toISOString()).toBe("2026-12-15T17:00:00.000Z");
    expect(toWIBDate(wibDateToInstant("2026-01-01"))).toBe("2026-01-01");
  });
  it("format lengkap", () => {
    expect(formatTanggal("2026-12-12T05:00:00Z")).toBe("12 Des 2026");
  });
  it("relatif mengikuti kalender WIB, bukan UTC", () => {
    expect(formatTanggalRelatif("2026-12-15T18:00:00Z", now)).toBe("hari ini"); // 16 Des 01.00 WIB
    expect(formatTanggalRelatif("2026-12-15T16:00:00Z", now)).toBe("kemarin"); // 15 Des 23.00 WIB
    expect(formatTanggalRelatif("2026-12-13T03:00:00Z", now)).toBe("3 hari lalu");
    expect(formatTanggalRelatif("2026-12-09T03:00:00Z", now)).toBe("9 Des");
    expect(formatTanggalRelatif("2025-12-20T03:00:00Z", now)).toBe("20 Des 2025");
  });
});
