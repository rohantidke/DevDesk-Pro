export const Tooltip = ({ label, children, position = 'top', className = '' }) => {
  const positions = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  return (
    <span className={`group relative inline-flex ${className}`}>
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute z-50 rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-[#0f172a] opacity-0 shadow-md transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 ${
          positions[position] || positions.top
        }`}
      >
        {label}
      </span>
    </span>
  );
};
