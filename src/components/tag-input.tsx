import { MAX_TAG, pecahTag } from "@shared/tag";
import { Input } from "@/components/ui/input";
import { useTag } from "@/lib/konten";

/**
 * Tag diketik dipisah koma (boleh berspasi, # di depan diabaikan). Tag yang pernah dipakai muncul sebagai saran
 * sekali ketuk, supaya penulisan tag yang sama konsisten antar konten.
 */
export function TagInput({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  const dipakai = pecahTag(value);
  const saran = useTag()
    .filter((t) => !dipakai.includes(t.nama))
    .slice(0, 8);
  return (
    <div className="flex flex-col gap-2">
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder="lampu, kamar tidur" autoComplete="off" />
      {saran.length > 0 && dipakai.length < MAX_TAG && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Pernah dipakai:</span>
          {saran.map((t) => (
            <button
              key={t.nama}
              type="button"
              onClick={() => onChange([...dipakai, t.nama].join(", "))}
              className="min-h-7 rounded-full bg-muted px-2.5 text-xs outline-none transition-colors hover:bg-tint hover:text-tint-foreground focus-visible:ring-3 focus-visible:ring-ring"
            >
              <span aria-hidden="true">+ </span>
              {t.nama}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
