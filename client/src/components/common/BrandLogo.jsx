export const BrandMark = ({ className = 'h-8 w-8' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 36 36"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <rect width="36" height="36" rx="10" fill="#2563EB" />
    <path
      d="M10 12.5C10 11.1193 11.1193 10 12.5 10H19.5C23.6421 10 27 13.3579 27 17.5C27 21.6421 23.6421 25 19.5 25H12.5C11.1193 25 10 23.8807 10 22.5V12.5Z"
      stroke="#FFFFFF"
      strokeWidth="2.2"
    />
    <circle cx="15.5" cy="17.5" r="2.1" fill="#FFFFFF" />
    <circle cx="21.5" cy="17.5" r="2.1" fill="#BFDBFE" />
    <path d="M17.6 17.5H19.4" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const BrandLogo = ({ compact = false }) => (
  <div className="flex items-center gap-2.5 select-none">
    <BrandMark className="h-8 w-8 shrink-0" />
    {!compact && (
      <div className="min-w-0 leading-tight">
        <div className="text-[15px] font-semibold tracking-tight text-[#0f172a]">
          DevDesk <span className="text-[#2563eb]">Pro</span>
        </div>
        <div className="text-[10px] font-medium tracking-wider text-[#64748b] uppercase">
          Enterprise ITSM
        </div>
      </div>
    )}
  </div>
);
