import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const StatCard = ({ title, value, icon: Icon, tone = 'blue', subtitle, to }) => {
  const tones = {
    indigo: 'bg-[#eff6ff] text-[#2563eb]',
    navy: 'bg-[#f8fafc] text-[#0f172a] border border-[#e2e8f0]',
    blue: 'bg-[#eff6ff] text-[#2563eb]',
    emerald: 'bg-emerald-50 text-[#16a34a]',
    amber: 'bg-amber-50 text-[#d97706]',
    red: 'bg-red-50 text-[#dc2626]',
  };

  const content = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-wider text-[#64748b] uppercase">
          {title}
        </p>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-[#0f172a]">{value ?? 0}</p>
        {subtitle && <p className="mt-1 text-xs text-[#64748b]">{subtitle}</p>}
      </div>
      <div className="flex flex-col items-end gap-1.5">
        {Icon && (
          <div className={`shrink-0 rounded-[10px] p-2 ${tones[tone] || tones.blue}`}>
            <Icon className="h-4 w-4" />
          </div>
        )}
        {to && (
          <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 transition group-hover:text-[#2563eb]" />
        )}
      </div>
    </div>
  );

  const baseClass =
    'group block rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-xs transition';

  if (to) {
    return (
      <Link
        to={to}
        className={`${baseClass} hover:-translate-y-0.5 hover:border-blue-200 hover:bg-[#eff6ff]/30 hover:shadow-sm`}
      >
        {content}
      </Link>
    );
  }

  return <div className={`${baseClass} hover:border-slate-300`}>{content}</div>;
};
