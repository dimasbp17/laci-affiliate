import { Ellipsis, Home, Link2, Package, type LucideIcon } from "lucide-react";

export type NavItem = { to: string; label: string; icon: LucideIcon };

/** Navigasi DESIGN.md §5, sama di navigasi bawah (HP) dan sidebar (desktop). */
export const NAV_ITEMS: NavItem[] = [
  { to: "/beranda", label: "Beranda", icon: Home },
  { to: "/cek-link", label: "Cek link", icon: Link2 },
  { to: "/produk", label: "Produk", icon: Package },
  { to: "/lainnya", label: "Lainnya", icon: Ellipsis },
];
