import { format } from "date-fns";
import { CalendarDays } from "lucide-react";
import { useState } from "react";
import { id as localeId } from "react-day-picker/locale";
import { formatTanggal, wibDateToInstant } from "@shared/lib/date";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/** Pilih tanggal kalender; nilai "YYYY-MM-DD" atau "" (kosong). */
export function TanggalPicker({
  id,
  value,
  onChange,
  placeholder = "Pilih tanggal",
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id={id} variant="outline" className="w-full justify-start font-normal">
          <CalendarDays aria-hidden="true" />
          {value ? formatTanggal(wibDateToInstant(value)) : <span className="truncate text-muted-foreground">{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={localeId}
          // Kalender bekerja di waktu lokal perangkat: tanggal yang diklik = tanggal yang disimpan.
          selected={value ? new Date(`${value}T00:00:00`) : undefined}
          onSelect={(d) => {
            if (d) onChange(format(d, "yyyy-MM-dd"));
            setOpen(false);
          }}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}
