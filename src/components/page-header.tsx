import { ArrowLeft } from "lucide-react";
import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Elemen slot di top bar (AppLayout). Halaman mengisinya lewat <PageHeader>. */
export const TopBarSlot = createContext<HTMLElement | null>(null);

/**
 * Isi top bar: judul halaman di kiri, satu aksi di kanan (opsional), tombol kembali untuk halaman detail.
 * Dirender ke top bar lewat portal supaya tiap halaman tetap menentukan judul & aksinya sendiri.
 */
export function PageHeader({
  title,
  back,
  action,
  logoOnly,
}: {
  title: string;
  back?: string;
  action?: ReactNode;
  /** Beranda: top bar hanya logo di HP (judulnya sapaan di isi halaman), kosong di desktop. */
  logoOnly?: boolean;
}) {
  const slot = useContext(TopBarSlot);
  if (!slot) return null;
  if (logoOnly) {
    return createPortal(
      <>
        <title>{`${title} · Laci`}</title>
        <Logo className="md:hidden" />
      </>,
      slot,
    );
  }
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
      <h1
        className={cn(
          "min-w-0 flex-1 font-display font-semibold tracking-tight text-balance md:text-3xl",
          back ? "line-clamp-2 text-xl leading-tight" : "truncate text-2xl",
        )}
      >
        {title}
      </h1>
      {action}
    </>,
    slot,
  );
}
