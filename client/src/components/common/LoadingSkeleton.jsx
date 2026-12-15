export function LoadingSkeleton({ rows = 3, className = '' }) {
  return (
    <div className={`space-y-4 animate-pulse ${className}`} role="status" aria-label="Loading">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: Math.min(rows, 4) }).map((_, idx) => (
          <div key={idx} className="h-28 rounded-2xl bg-mint-100/60 border border-mint-200/60" />
        ))}
      </div>
      <div className="h-52 rounded-2xl bg-mint-50 border border-mint-200/50" />
    </div>
  );
}
