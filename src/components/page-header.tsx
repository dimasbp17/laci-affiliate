import { ArrowLeft } from "lucide-react";
import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";

/** Elemen slot di top bar (AppLayout). Halaman mengisinya lewat <PageHeader>. */
export const TopBarSlot = createContext<HTMLElement | null>(null);

/**
 * Isi top bar: judul halaman di kiri, satu aksi di kanan (opsional), tombol kembali untuk halaman detail.
 * Dirender ke top bar lewat portal supaya tiap halaman tetap menentukan judul & aksinya sendiri.
 */
export function PageHeader({ title, back, action }: { title: string; back?: string; action?: ReactNode }) {
  const slot = useContext(TopBarSlot);
  if (!slot) return null;
  return createPortal(
    <>
      <title>{`${title} · Laci`}</title>
      {back && (
        <Button asChild variant="ghost" size="icon" className="-ml-2">
          <Link to={back} aria-label="Kembali">
            <ArrowLeft className="size-5" aria-hidden="true" />
          </Link>
        </Button>
      )}
      <h1 className="min-w-0 flex-1 truncate text-xl font-semibold md:text-2xl">{title}</h1>
      {action}
    </>,
    slot,
  );
}
