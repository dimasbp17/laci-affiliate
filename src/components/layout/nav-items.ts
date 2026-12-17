import { Clapperboard, Home, Link2, Settings, type LucideIcon } from "lucide-react";

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Kapan item ini aktif; sub-halaman ikut menu induknya, kecuali yang punya menu sendiri. */
  aktif: (path: string) => boolean;
};

/** Navigasi utama, urutan sama di navigasi bawah (HP) dan sidebar (desktop). Buat konten ada di halaman Konten & Beranda. */
export const NAV_ITEMS: NavItem[] = [
  { to: "/beranda", label: "Beranda", icon: Home, aktif: (p) => p === "/beranda" },
  { to: "/konten", label: "Konten", icon: Clapperboard, aktif: (p) => p.startsWith("/konten") },
  { to: "/cari", label: "Cari link", icon: Link2, aktif: (p) => p === "/cari" },
  { to: "/pengaturan", label: "Pengaturan", icon: Settings, aktif: (p) => p === "/pengaturan" },
];
