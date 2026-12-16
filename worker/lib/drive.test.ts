import { describe, expect, it } from "vitest";
import { driveError, isGoogleThumbnailHost } from "./drive-errors";

describe("driveError", () => {
  it.each([
    [401, undefined, "google_reauth"],
    [404, "notFound", "drive_not_found"],
    [429, undefined, "drive_quota"],
    [403, "userRateLimitExceeded", "drive_quota"],
    [403, "dailyLimitExceeded", "drive_quota"],
    [403, "appNotAuthorizedToFile", "drive_forbidden"],
    [403, "storageQuotaExceeded", "drive_full"],
    [403, undefined, "drive_forbidden"],
    [500, "backendError", "google_unavailable"],
    [0, undefined, "google_unavailable"],
  ])("%i %s → %s", (status, reason, code) => {
    expect(driveError(status, reason).code).toBe(code);
  });

  it("pesan error menyertakan langkah perbaikan", () => {
    expect(driveError(404).message).toMatch(/tambahkan ulang/);
  });
});

describe("isGoogleThumbnailHost", () => {
  it("hanya host gambar Google lewat https", () => {
    expect(isGoogleThumbnailHost("https://lh3.googleusercontent.com/abc=s220")).toBe(true);
    expect(isGoogleThumbnailHost("https://drive.google.com/thumbnail?id=1")).toBe(true);
    expect(isGoogleThumbnailHost("http://lh3.googleusercontent.com/abc")).toBe(false);
    expect(isGoogleThumbnailHost("https://evil.com/googleusercontent.com")).toBe(false);
    expect(isGoogleThumbnailHost("https://googleusercontent.com.evil.com/x")).toBe(false);
    expect(isGoogleThumbnailHost("bukan url")).toBe(false);
  });
});
