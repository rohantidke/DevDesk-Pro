import { formatDateTime, formatRelativeTime } from '../../utils/formatters.js';

export const ActivityTimeline = ({ activity = [] }) => (
  <div className="dd-card p-6">
    <h2 className="mb-4 text-sm font-semibold text-[#0f172a]">Activity Timeline</h2>
    {activity.length === 0 ? (
      <p className="text-sm text-[#64748b]">No activity entries yet.</p>
    ) : (
      <ol className="space-y-4 border-l border-[#e2e8f0] pl-4">
        {activity.map((entry) => (
          <li key={entry._id} className="relative">
            <span className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full bg-[#2563eb] ring-4 ring-white" />
            <p className="text-sm text-[#0f172a]">{entry.description}</p>
            <p
              className="mt-0.5 text-xs text-[#64748b]"
              title={formatDateTime(entry.createdAt)}
            >
              {entry.user?.name || 'System'} · {formatRelativeTime(entry.createdAt)}
            </p>
          </li>
        ))}
      </ol>
    )}
  </div>
);
