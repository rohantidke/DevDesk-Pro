import { Search } from 'lucide-react';

const FieldShell = ({ id, label, required, helperText, error, children }) => (
  <div className="space-y-1.5">
    {label && (
      <label htmlFor={id} className="block text-xs font-medium text-[#0f172a]">
        {label}
        {required && <span className="ml-0.5 text-[#dc2626]">*</span>}
      </label>
    )}
    {children}
    {error ? (
      <p className="text-xs font-medium text-[#dc2626]" role="alert">
        {error}
      </p>
    ) : helperText ? (
      <p className="text-xs text-[#64748b]">{helperText}</p>
    ) : null}
  </div>
);

export const Input = ({ id, label, required, helperText, error, className = '', ...props }) => (
  <FieldShell id={id} label={label} required={required} helperText={helperText} error={error}>
    <input
      id={id}
      required={required}
      className={`dd-input h-10 w-full px-3.5 text-sm disabled:opacity-60 ${
        error ? 'border-[#dc2626] focus:border-[#dc2626]' : ''
      } ${className}`}
      {...props}
    />
  </FieldShell>
);

export const SearchInput = ({ className = '', placeholder = 'Search...', ...props }) => (
  <div className="relative">
    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748b]" />
    <input
      type="search"
      placeholder={placeholder}
      className={`dd-input h-10 w-full pr-3 pl-9 text-sm ${className}`}
      {...props}
    />
  </div>
);

export const Select = ({
  id,
  label,
  required,
  helperText,
  error,
  className = '',
  children,
  ...props
}) => (
  <FieldShell id={id} label={label} required={required} helperText={helperText} error={error}>
    <select
      id={id}
      required={required}
      className={`dd-input h-10 w-full px-3 text-sm disabled:opacity-60 ${
        error ? 'border-[#dc2626] focus:border-[#dc2626]' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </select>
  </FieldShell>
);

export const Textarea = ({
  id,
  label,
  required,
  helperText,
  error,
  rows = 4,
  className = '',
  ...props
}) => (
  <FieldShell id={id} label={label} required={required} helperText={helperText} error={error}>
    <textarea
      id={id}
      rows={rows}
      required={required}
      className={`dd-input w-full px-3.5 py-2.5 text-sm disabled:opacity-60 ${
        error ? 'border-[#dc2626] focus:border-[#dc2626]' : ''
      } ${className}`}
      {...props}
    />
  </FieldShell>
);
