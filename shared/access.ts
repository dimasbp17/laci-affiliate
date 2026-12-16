/**
 * Peran pengguna (pola Kocek). Belum dipakai di MVP: semua pengguna = owner atas datanya sendiri.
 * Saat staff dipakai nanti, aturan izin bersama (server + klien) ditaruh di file ini.
 */
export const ROLES = ["owner", "staff"] as const;
export type Role = (typeof ROLES)[number];
