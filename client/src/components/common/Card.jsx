export function Card({ children, className = '', padding = 'p-4 sm:p-5', ...props }) {
  return (
    <div
      className={`rounded-2xl bg-white border border-emerald-900/10 shadow-card ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
