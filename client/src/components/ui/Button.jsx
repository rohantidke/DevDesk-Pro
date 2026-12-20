import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#2563eb] text-white border border-transparent hover:bg-[#1d4ed8] disabled:opacity-60',
  secondary:
    'bg-[#eff6ff] text-[#2563eb] border border-blue-200 hover:bg-blue-100',
  outline:
    'bg-white text-[#0f172a] border border-[#e2e8f0] hover:bg-[#eff6ff] hover:text-[#2563eb] hover:border-blue-200',
  ghost:
    'bg-transparent text-[#64748b] border border-transparent hover:bg-[#eff6ff] hover:text-[#2563eb]',
  danger:
    'bg-[#dc2626] text-white border border-transparent hover:bg-red-700 disabled:opacity-60',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-sm gap-2',
};

export const Button = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...props
}) => (
  <button
    type={type}
    disabled={disabled || loading}
    className={`inline-flex items-center justify-center rounded-[10px] font-semibold transition duration-150 disabled:cursor-not-allowed disabled:opacity-60 ${
      VARIANTS[variant] || VARIANTS.primary
    } ${SIZES[size] || SIZES.md} ${className}`}
    {...props}
  >
    {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin" />}
    {children}
  </button>
);
