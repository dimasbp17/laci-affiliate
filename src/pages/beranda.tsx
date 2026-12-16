import { Package } from "lucide-react";
import { Link } from "react-router";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";

// shortcut: hanya keadaan kosong; dashboard dibuat di fase 4.
export function BerandaPage() {
  return (
    <>
      <PageHeader title="Beranda" />
      <EmptyState
        icon={Package}
        title="Belum ada produk. Tempel link Shopee untuk mulai."
        action={
          <Button asChild>
            <Link to="/cek-link">Cek link</Link>
          </Button>
        }
      />
    </>
  );
}
