"use client";
import * as React from "react";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

export function Dialog({
  open,
  onOpenChangeAction,
  children,
  ariaLabel = "Dialog",
}: {
  open: boolean;
  onOpenChangeAction: (v: boolean) => void;
  children: React.ReactNode;
  ariaLabel?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChangeAction(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChangeAction]);

  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={() => onOpenChangeAction(false)}
      />
      <div className="relative z-50 w-full max-w-3xl max-h-[90vh] overflow-hidden">{children}</div>
    </div>
  );
}

export function DialogContent({
  className,
  children,
  onCloseAction,
}: {
  className?: string;
  children: React.ReactNode;
  onCloseAction?: () => void;
}) {
  return (
    <div
      className={cn(
        "bg-surface text-ink border border-border-subtle rounded-xl shadow-2xl overflow-auto max-h-[90vh] relative",
        className
      )}
    >
      {onCloseAction && (
        <button
          type="button"
          onClick={onCloseAction}
          aria-label="Tutup dialog"
          className="absolute right-3 top-3 h-9 w-9 grid place-items-center rounded-lg hover:bg-recessed text-ink z-10"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
      {children}
    </div>
  );
}

export function DialogHeader({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("p-5 border-b border-border-subtle", className)}>{children}</div>;
}
