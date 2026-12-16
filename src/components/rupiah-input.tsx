import type { ComponentProps } from "react";
import { formatNumber } from "@shared/lib/money";
import { Input } from "@/components/ui/input";

/** Input harga: prefix "Rp", titik ribuan saat diketik, keyboard angka (DESIGN.md §6). */
export function RupiahInput({
  value,
  onValueChange,
  ...props
}: Omit<ComponentProps<"input">, "value" | "onChange"> & { value: string; onValueChange: (v: string) => void }) {
  return (
    <div className="relative">
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">
        Rp
      </span>
      <Input
        {...props}
        inputMode="numeric"
        autoComplete="off"
        className="pl-9 tabular-nums"
        value={value}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 13);
          onValueChange(digits ? formatNumber(Number(digits)) : "");
        }}
      />
    </div>
  );
}
