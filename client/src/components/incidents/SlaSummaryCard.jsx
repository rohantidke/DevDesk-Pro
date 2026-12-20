import { Clock } from 'lucide-react';
import { formatDateTime, formatMinutes } from '../../utils/formatters.js';
import { SlaBadge } from '../common/Badges.jsx';

export const SlaSummaryCard = ({ incident }) => (
  <div className="dd-card p-5">
    <div className="mb-3 flex items-center justify-between">
      <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0f172a]">
        <Clock className="h-4 w-4 text-[#2563eb]" />
        SLA Details
      </h2>
      <SlaBadge status={incident.sla?.status || 'on_track'} />
    </div>
    <dl className="space-y-2.5 text-xs">
      <div className="flex justify-between gap-2">
        <dt className="text-[#64748b]">Response due</dt>
        <dd className="font-medium text-[#0f172a]">{formatDateTime(incident.responseDueAt)}</dd>
      </div>
      <div className="flex justify-between gap-2">
        <dt className="text-[#64748b]">Resolution due</dt>
        <dd className="font-medium text-[#0f172a]">{formatDateTime(incident.dueDate)}</dd>
      </div>
      <div className="flex justify-between gap-2">
        <dt className="text-[#64748b]">First response</dt>
        <dd className="font-medium text-[#0f172a]">
          {formatMinutes(incident.sla?.responseTimeMinutes)}
        </dd>
      </div>
      <div className="flex justify-between gap-2">
        <dt className="text-[#64748b]">Resolution time</dt>
        <dd className="font-medium text-[#0f172a]">
          {formatMinutes(incident.sla?.resolutionTimeMinutes)}
        </dd>
      </div>
    </dl>
  </div>
);
