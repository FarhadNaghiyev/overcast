export default function ScanLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Skan yüklənir">
      <div className="h-16 rounded-2xl bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl bg-[var(--surface)] border border-[var(--border)] animate-pulse"
          />
        ))}
      </div>
      <div className="h-64 rounded-2xl bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
    </div>
  );
}
