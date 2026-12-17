import { Home, Link2, Package, Settings, type LucideIcon } from "lucide-react";

export type NavItem = { to: string; label: string; icon: LucideIcon };

export const CEK_LINK: NavItem = { to: "/cek-link", label: "Cek link", icon: Link2 };

/** Navigasi DESIGN v2 §6, urutan sama di navigasi bawah (HP) dan sidebar (desktop). */
export const NAV_ITEMS: NavItem[] = [
  { to: "/beranda", label: "Beranda", icon: Home },
  CEK_LINK,
  { to: "/produk", label: "Produk", icon: Package },
  { to: "/pengaturan", label: "Pengaturan", icon: Settings },
];
