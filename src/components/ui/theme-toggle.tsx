"use client";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className, showLabel = false }: { className?: string; showLabel?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Ubah ke mode terang" : "Ubah ke mode gelap"}
      aria-pressed={isDark}
      className={cn(
        "inline-flex items-center justify-center gap-2 min-h-[38px] min-w-[38px] px-2.5 rounded-lg border border-border-subtle bg-surface text-ink hover:bg-recessed active:scale-[0.98] transition-colors text-xs font-medium",
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      {showLabel && <span>{isDark ? "Terang" : "Gelap"}</span>}
    </button>
  );
}
