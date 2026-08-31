"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

export function Dialog({ open, onOpenChangeAction, children }: { open: boolean; onOpenChangeAction: (v: boolean) => void; children: React.ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => onOpenChangeAction(false)} />
      <div className="relative z-50 w-full max-w-3xl max-h-[90vh] overflow-hidden">{children}</div>
    </div>
  );
}
export function DialogContent({ className, children, onCloseAction }: { className?: string; children: React.ReactNode; onCloseAction?: () => void }) {
  return (
    <div className={cn("bg-[#f1f2f4] rounded-xl shadow-xl mx-4 overflow-auto max-h-[90vh] relative", className)}>
      {onCloseAction && (
        <button onClick={onCloseAction} className="absolute right-3 top-3 p-1.5 rounded-md hover:bg-black/10 z-10">
          <X className="h-5 w-5" />
        </button>
      )}
      {children}
    </div>
  );
}
export function DialogHeader({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("p-4", className)}>{children}</div>;
}
