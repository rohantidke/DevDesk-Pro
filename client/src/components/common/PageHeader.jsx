export const PageHeader = ({ title, description, actions }) => (
  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
    <div>
      <h1 className="text-xl font-semibold tracking-tight text-[#0f172a] sm:text-2xl">{title}</h1>
      {description && <p className="mt-0.5 text-sm text-[#64748b]">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);
