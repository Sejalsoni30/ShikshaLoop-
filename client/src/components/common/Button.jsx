export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  ...props
}) {
  const variants = {
    primary:
      'bg-forest-900 text-white hover:bg-forest-950 focus:ring-2 focus:ring-forest-800/30 shadow-sm',
    secondary:
      'bg-mint-50 text-forest-900 border border-mint-200 hover:bg-mint-100',
    outline:
      'bg-white text-slate-800 border border-slate-200 hover:bg-slate-50 hover:border-slate-300',
    danger:
      'bg-red-700 text-white hover:bg-red-800 focus:ring-2 focus:ring-red-600/30',
    ghost: 'bg-transparent text-slate-700 hover:bg-mint-50 hover:text-forest-900'
  };

  const sizes = {
    sm: 'px-3 py-2 text-xs min-h-[38px]',
    md: 'px-4 py-2.5 text-sm min-h-[44px]',
    lg: 'px-6 py-3 text-base min-h-[48px]'
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
