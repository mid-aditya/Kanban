"use client";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-lg mx-auto my-16 p-6 rounded-xl border border-border-subtle bg-surface space-y-4">
      <h1 className="font-display text-2xl text-ink">Terjadi kendala saat memuat halaman</h1>
      <p className="text-sm text-ink-muted">
        {error?.message || "Permintaan tidak dapat diselesaikan sekarang. Coba muat ulang area kerja ini."}
      </p>
      <div className="flex gap-2">
        <Button onClick={reset}>Coba muat ulang</Button>
      </div>
    </div>
  );
}
