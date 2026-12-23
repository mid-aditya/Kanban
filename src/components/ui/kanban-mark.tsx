import { cn } from "@/lib/utils";

export function KanbanMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-ink text-canvas",
        className
      )}
    >
      <span className="grid grid-cols-3 gap-[2px] w-4 h-4 items-start">
        <span className="h-4 rounded-[1.5px] bg-current opacity-90" />
        <span className="h-2.5 rounded-[1.5px] bg-terracotta" />
        <span className="h-3.5 rounded-[1.5px] bg-current opacity-65" />
      </span>
    </span>
  );
}
