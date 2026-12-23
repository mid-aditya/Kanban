export default function DashboardLoading() {
  return (
    <div className="max-w-[1120px] mx-auto p-6 md:p-8 space-y-6" role="status" aria-live="polite">
      <div className="space-y-2">
        <div className="h-8 w-44 rounded-lg bg-recessed animate-pulse" />
        <p className="text-xs font-mono text-ink-muted">Memuat ruang kerja dan papan...</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-[120px] rounded-xl border border-border-subtle bg-surface animate-pulse" />
        ))}
      </div>
    </div>
  );
}
