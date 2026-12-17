import { Clapperboard, Home, Link2, Plus, Settings, type LucideIcon } from "lucide-react";

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Kapan item ini aktif; sub-halaman ikut menu induknya, kecuali yang punya menu sendiri. */
  aktif: (path: string) => boolean;
};

export const BUAT_KONTEN: NavItem = { to: "/konten/baru", label: "Buat konten", icon: Plus, aktif: (p) => p === "/konten/baru" };

/** Navigasi v2 (SPEC §4 V2-2), urutan sama di navigasi bawah (HP) dan sidebar (desktop). */
export const NAV_ITEMS: NavItem[] = [
  { to: "/beranda", label: "Beranda", icon: Home, aktif: (p) => p === "/beranda" },
  { to: "/konten", label: "Konten", icon: Clapperboard, aktif: (p) => p.startsWith("/konten") && !BUAT_KONTEN.aktif(p) },
  BUAT_KONTEN,
  { to: "/cari", label: "Cari link", icon: Link2, aktif: (p) => p === "/cari" },
  { to: "/pengaturan", label: "Pengaturan", icon: Settings, aktif: (p) => p === "/pengaturan" },
];
