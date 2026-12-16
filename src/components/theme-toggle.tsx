import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const OPTIONS = [
  { value: "light", label: "Terang", Icon: Sun },
  { value: "dark", label: "Gelap", Icon: Moon },
  { value: "system", label: "Ikuti sistem", Icon: Monitor },
] as const;

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      value={theme ?? "system"}
      onValueChange={(v) => v && setTheme(v)}
      aria-label="Tema tampilan"
      className="w-full"
    >
      {OPTIONS.map(({ value, label, Icon }) => (
        <ToggleGroupItem key={value} value={value} className="h-11 flex-1 gap-1.5 md:h-9">
          <Icon className="size-4" aria-hidden="true" />
          <span className="text-sm">{label}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
