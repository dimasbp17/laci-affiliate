import { Link2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";

// shortcut: placeholder; fitur cek link dibuat di fase 2.
export function CekLinkPage() {
  return (
    <>
      <PageHeader title="Cek link" />
      <EmptyState icon={Link2} title="Cek link Shopee hadir di fase 2." />
    </>
  );
}
