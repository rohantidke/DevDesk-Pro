export const Card = ({ className = '', children }) => (
  <div className={`dd-card ${className}`}>{children}</div>
);

export const CardHeader = ({ title, description, action, className = '' }) => (
  <div
    className={`flex items-start justify-between gap-4 border-b border-[#e2e8f0] px-5 py-4 ${className}`}
  >
    <div>
      <h2 className="text-sm font-semibold text-[#0f172a]">{title}</h2>
      {description && <p className="mt-0.5 text-xs text-[#64748b]">{description}</p>}
    </div>
    {action}
  </div>
);

export const CardBody = ({ className = '', children }) => (
  <div className={`p-5 ${className}`}>{children}</div>
);

export const CardFooter = ({ className = '', children }) => (
  <div className={`border-t border-[#e2e8f0] bg-[#f8fafc]/60 px-5 py-3.5 ${className}`}>
    {children}
  </div>
);
