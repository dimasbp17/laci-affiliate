import type { ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useIsDesktop } from "@/hooks/use-media-query";

/** Dialog di desktop, Drawer (bottom sheet) di HP. DESIGN.md §5: pakai ini untuk semua dialog. */
export function ResponsiveDialog({
  open,
  onOpenChange,
  title,
  description,
  footer,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Tombol aksi; di HP tampil menumpuk di bawah. */
  footer?: ReactNode;
  children?: ReactNode;
  /** Kelas tambahan untuk Dialog desktop, mis. `sm:max-w-md` untuk dialog yang lebih lebar. */
  className?: string;
}) {
  const isDesktop = useIsDesktop();
  // Tanpa deskripsi: aria-describedby undefined eksplisit supaya Radix tidak memperingatkan.
  const describedBy = description ? {} : { "aria-describedby": undefined };

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className={className} {...describedBy}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          {children}
          {footer && <DialogFooter>{footer}</DialogFooter>}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent {...describedBy}>
        <DrawerHeader className="text-left">
          <DrawerTitle>{title}</DrawerTitle>
          {description && <DrawerDescription>{description}</DrawerDescription>}
        </DrawerHeader>
        {children && <div className="px-4">{children}</div>}
        {footer && <DrawerFooter className="pb-safe">{footer}</DrawerFooter>}
      </DrawerContent>
    </Drawer>
  );
}
