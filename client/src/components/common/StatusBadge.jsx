export function StatusBadge({ children, tone = 'mint', className = '' }) {
  const tones = {
    mint: 'bg-mint-50 text-forest-900 border-mint-200',
    green: 'bg-emerald-100 text-emerald-950 border-emerald-300',
    amber: 'bg-amber-50 text-amber-900 border-amber-200',
    red: 'bg-red-50 text-red-900 border-red-200',
    slate: 'bg-slate-100 text-slate-800 border-slate-200',
    sky: 'bg-sky-50 text-sky-900 border-sky-200'
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tones[tone] || tones.mint} ${className}`}
    >
      {children}
    </span>
  );
}
