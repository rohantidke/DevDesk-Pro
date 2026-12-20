export const Tabs = ({ tabs = [], activeTab, onChange, className = '' }) => (
  <div
    role="tablist"
    className={`inline-flex flex-wrap gap-1 rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] p-1 ${className}`}
  >
    {tabs.map((tab) => {
      const isActive = tab.value === activeTab;
      return (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={isActive}
          onClick={() => onChange(tab.value)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition duration-150 ${
            isActive
              ? 'bg-[#eff6ff] text-[#2563eb]'
              : 'text-[#64748b] hover:bg-white hover:text-[#0f172a]'
          }`}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#64748b] ring-1 ring-[#e2e8f0]">
              {tab.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);
