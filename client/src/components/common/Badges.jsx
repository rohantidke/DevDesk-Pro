import {
  PRIORITY_LABELS,
  ROLE_LABELS,
  SLA_STATUS_LABELS,
  STATUS_LABELS,
} from '../../utils/formatters.js';

const STATUS_STYLES = {
  open: 'bg-[#eff6ff] text-[#2563eb] border-blue-200',
  assigned: 'bg-sky-50 text-sky-700 border-sky-200',
  in_progress: 'bg-amber-50 text-[#d97706] border-amber-200',
  pending: 'bg-[#f8fafc] text-[#475569] border-[#e2e8f0]',
  resolved: 'bg-emerald-50 text-[#16a34a] border-emerald-200',
  closed: 'bg-[#f8fafc] text-[#64748b] border-[#e2e8f0]',
};

const PRIORITY_STYLES = {
  low: 'bg-[#f8fafc] text-[#64748b] border-[#e2e8f0]',
  medium: 'bg-[#eff6ff] text-[#2563eb] border-blue-200',
  high: 'bg-amber-50 text-[#d97706] border-amber-200',
  critical: 'bg-red-50 text-[#dc2626] border-red-200',
};

const PRIORITY_DOTS = {
  low: 'bg-slate-400',
  medium: 'bg-[#2563eb]',
  high: 'bg-[#d97706]',
  critical: 'bg-[#dc2626]',
};

const SLA_STYLES = {
  on_track: 'bg-emerald-50 text-[#16a34a] border-emerald-200',
  met: 'bg-emerald-50 text-[#16a34a] border-emerald-200',
  at_risk: 'bg-amber-50 text-[#d97706] border-amber-200',
  breached: 'bg-red-50 text-[#dc2626] border-red-200',
};

const ROLE_STYLES = {
  admin: 'bg-[#eff6ff] text-[#2563eb] border-blue-200',
  engineer: 'bg-sky-50 text-sky-700 border-sky-200',
  employee: 'bg-[#f8fafc] text-[#475569] border-[#e2e8f0]',
};

export const StatusBadge = ({ status }) => (
  <span
    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
      STATUS_STYLES[status] || STATUS_STYLES.open
    }`}
  >
    {STATUS_LABELS[status] || status}
  </span>
);

export const PriorityBadge = ({ priority }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
      PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium
    }`}
  >
    <span className={`h-1.5 w-1.5 rounded-full ${PRIORITY_DOTS[priority] || 'bg-[#2563eb]'}`} />
    {PRIORITY_LABELS[priority] || priority}
  </span>
);

export const SlaBadge = ({ status }) => (
  <span
    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
      SLA_STYLES[status] || SLA_STYLES.on_track
    }`}
  >
    {SLA_STATUS_LABELS[status] || status}
  </span>
);

export const RoleBadge = ({ role }) => (
  <span
    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
      ROLE_STYLES[role] || ROLE_STYLES.employee
    }`}
  >
    {ROLE_LABELS[role] || role}
  </span>
);
