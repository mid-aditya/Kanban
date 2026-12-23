"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { KanbanMark } from "@/components/ui/kanban-mark";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const NAV_LINKS = [
  { href: "#alur", label: "Alur kerja" },
  { href: "#kemampuan", label: "Kemampuan" },
  { href: "#arsitektur", label: "Arsitektur" },
];

export function LandingNav() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <nav
      aria-label="Navigasi utama"
      className="sticky top-0 z-40 bg-canvas/95 border-b border-border-subtle"
    >
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 min-h-[44px]">
          <KanbanMark />
          <span className="font-mono text-xs tracking-[0.14em] font-medium text-ink">KANBAN</span>
        </Link>

        <div className="hidden md:flex items-center gap-7 text-sm text-ink-muted">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="py-2 hover:text-ink transition-colors"
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/login"
            className="hidden sm:inline-flex min-h-[40px] px-4 items-center justify-center rounded-lg border border-border-strong/50 bg-surface text-sm font-medium text-ink hover:bg-recessed transition-colors"
          >
            Masuk
          </Link>
          <Link
            href="/register"
            className="hidden sm:inline-flex min-h-[40px] px-4 items-center justify-center rounded-lg bg-terracotta text-terracotta-ink text-sm font-medium hover:bg-terracotta-hover transition-colors"
          >
            Buat akun
          </Link>

          <button
            ref={triggerRef}
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-controls="landing-mobile-menu"
            className="md:hidden inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg border border-border-subtle bg-surface text-ink hover:bg-recessed text-sm font-medium"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Menu</span>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="landing-mobile-menu"
          className="md:hidden border-t border-border-subtle bg-surface px-4 py-4 space-y-2"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-ink hover:bg-recessed"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-2 border-t border-border-subtle flex flex-col gap-2">
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center min-h-[44px] rounded-lg border border-border-strong/50 bg-canvas text-sm font-medium text-ink hover:bg-recessed"
            >
              Masuk ke akun
            </Link>
            <Link
              href="/register"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center min-h-[44px] rounded-lg bg-terracotta text-terracotta-ink text-sm font-medium hover:bg-terracotta-hover"
            >
              Buat akun gratis
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
