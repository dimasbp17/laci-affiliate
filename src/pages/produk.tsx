import { Package } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";

// shortcut: placeholder; daftar produk dibuat di fase 2.
export function ProdukPage() {
  return (
    <>
      <PageHeader title="Produk" />
      <EmptyState icon={Package} title="Daftar produk hadir di fase 2." />
    </>
  );
}
