import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "../app/useTheme";
import { cn } from "../lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { mode, setTheme } = useTheme();
  const next = mode === "system" ? "light" : mode === "light" ? "dark" : "system";
  const Icon = mode === "system" ? Monitor : mode === "light" ? Sun : Moon;
  const label = `Theme: ${mode}. Switch to ${next} theme`;
  return <button type="button" onClick={() => setTheme(next)}
    className={cn("flex size-10 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-muted hover:text-accent", className)}
    aria-label={label} title={label}>
    <Icon size={18} aria-hidden="true"/>
  </button>;
}
