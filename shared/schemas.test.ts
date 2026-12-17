import { describe, expect, it } from "vitest";
import { komisiSchema } from "./schemas";

describe("komisiSchema", () => {
  it("Rupiah bulat ≥ 0 atau null", () => {
    expect(komisiSchema.parse({ komisi: 25000 })).toEqual({ komisi: 25000 });
    expect(komisiSchema.parse({ komisi: 0 })).toEqual({ komisi: 0 });
    expect(komisiSchema.parse({ komisi: null })).toEqual({ komisi: null });
  });

  it("menolak minus, pecahan, teks, dan angka berlebihan", () => {
    for (const komisi of [-1, 12.5, "25000", 1e13, undefined]) {
      expect(komisiSchema.safeParse({ komisi }).success).toBe(false);
    }
  });
});
