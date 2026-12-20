import { AlertTriangle, Clock, Save, ShieldCheck, Timer } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { PriorityBadge, SlaBadge, StatusBadge } from '../components/common/Badges.jsx';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { StatCard } from '../components/common/StatCard.jsx';
import { EmptyState, ErrorState, PageSkeleton } from '../components/common/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { dashboardService } from '../services/dashboardService.js';
import { incidentService } from '../services/incidentService.js';
import { slaService } from '../services/slaService.js';
import { formatDateTime, getErrorMessage } from '../utils/formatters.js';

const formatRemainingTime = (dueDate) => {
  if (!dueDate) return '—';
  const diffMs = new Date(dueDate).getTime() - Date.now();
  const absMinutes = Math.round(Math.abs(diffMs) / (60 * 1000));
  const hours = Math.floor(absMinutes / 60);
  const mins = absMinutes % 60;
  const duration = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  return diffMs < 0 ? `${duration} overdue` : `${duration} left`;
};

export const SlaPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [policies, setPolicies] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [slaIncidents, setSlaIncidents] = useState([]);
  const [compliance, setCompliance] = useState(null);
  const [avgResolutionHours, setAvgResolutionHours] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingPriority, setSavingPriority] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [policyList, incidentResult, dashboardData] = await Promise.all([
        slaService.list(),
        incidentService.list({ limit: 50, sortBy: 'createdAt', sortOrder: 'desc' }),
        isAdmin ? dashboardService.get() : Promise.resolve(null),
      ]);

      setPolicies(policyList);
      setSlaIncidents(incidentResult.incidents || []);
      if (dashboardData?.summary) {
        setCompliance(dashboardData.summary.slaCompliancePercent);
        setAvgResolutionHours(dashboardData.summary.avgResolutionHours);
      }

      const map = {};
      for (const p of policyList) {
        map[p.priority] = {
          responseTime: p.responseTime,
          resolutionTime: p.resolutionTime,
        };
      }
      setDrafts(map);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load SLA data.'));
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSave = async (priority) => {
    const draft = drafts[priority];
    const responseTime = Number(draft.responseTime);
    const resolutionTime = Number(draft.resolutionTime);

    if (!responseTime || responseTime < 0.1 || !resolutionTime || resolutionTime < 0.1) {
      toast.error('Targets must be greater than 0 hours.');
      return;
    }
    if (resolutionTime < responseTime) {
      toast.error('Resolution target must be greater than or equal to response target.');
      return;
    }

    setSavingPriority(priority);
    try {
      await slaService.upsert(priority, { responseTime, resolutionTime });
      toast.success(`SLA policy updated for ${priority}.`);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update SLA policy.'));
    } finally {
      setSavingPriority('');
    }
  };

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  const activeIncidents = slaIncidents.filter(
    (inc) => inc.status !== 'resolved' && inc.status !== 'closed',
  );
  const breached = activeIncidents.filter((inc) => inc.sla?.status === 'breached');
  const atRisk = activeIncidents.filter((inc) => inc.sla?.status === 'at_risk');
  const onTrack = activeIncidents.filter((inc) => inc.sla?.status === 'on_track');
  const attentionList = [...breached, ...atRisk].sort(
    (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime(),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="SLA Management"
        description="Live response & resolution targets, at-risk monitoring, and breach tracking (calendar hours)."
      />

      {/* Live Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Breached Active"
          value={breached.length}
          icon={AlertTriangle}
          tone="red"
          subtitle="Past resolution deadline"
        />
        <StatCard
          title="At Risk"
          value={atRisk.length}
          icon={Timer}
          tone="amber"
          subtitle="≤ 25% SLA window remaining"
        />
        <StatCard
          title="On Track"
          value={onTrack.length}
          icon={Clock}
          tone="blue"
          subtitle="Active within SLA target"
        />
        <StatCard
          title={isAdmin ? 'SLA Compliance' : 'Tracked Active'}
          value={
            isAdmin ? (compliance == null ? '—' : `${compliance}%`) : activeIncidents.length
          }
          icon={ShieldCheck}
          tone="emerald"
          subtitle={
            isAdmin
              ? avgResolutionHours == null
                ? 'No resolved tickets yet'
                : `Avg resolution: ${avgResolutionHours}h`
              : 'From latest 50 accessible tickets'
          }
        />
      </div>

      {isAdmin && compliance != null && (
        <div className="dd-card p-5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#0f172a]">Organization SLA Compliance</span>
            <span className="font-semibold text-[#0f172a]">{compliance}%</span>
          </div>
          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#16a34a] transition-all duration-300"
              style={{ width: `${compliance}%` }}
            />
          </div>
        </div>
      )}

      {/* Priority Policies */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-[#0f172a]">Priority-Based SLA Policies</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {policies.map((policy) => {
            const draft = drafts[policy.priority] || policy;
            const invalidRange = Number(draft.resolutionTime) < Number(draft.responseTime);

            return (
              <div key={policy.priority} className="dd-card p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 text-[#2563eb]" />
                    <PriorityBadge priority={policy.priority} />
                  </div>
                  <span className="rounded-md border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-[11px] font-medium text-[#64748b]">
                    {policy.isCustom ? 'Custom policy' : 'Default policy'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor={`sla-response-${policy.priority}`}
                      className="mb-1 block text-xs font-medium text-[#0f172a]"
                    >
                      Response target (hrs)
                    </label>
                    <input
                      id={`sla-response-${policy.priority}`}
                      type="number"
                      step="0.25"
                      min="0.1"
                      disabled={!isAdmin}
                      value={draft.responseTime}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [policy.priority]: { ...draft, responseTime: e.target.value },
                        }))
                      }
                      className="dd-input h-10 w-full px-3 text-sm disabled:bg-[#f8fafc] disabled:opacity-70"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`sla-resolution-${policy.priority}`}
                      className="mb-1 block text-xs font-medium text-[#0f172a]"
                    >
                      Resolution target (hrs)
                    </label>
                    <input
                      id={`sla-resolution-${policy.priority}`}
                      type="number"
                      step="0.5"
                      min="0.1"
                      disabled={!isAdmin}
                      value={draft.resolutionTime}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [policy.priority]: { ...draft, resolutionTime: e.target.value },
                        }))
                      }
                      className={`dd-input h-10 w-full px-3 text-sm disabled:bg-[#f8fafc] disabled:opacity-70 ${
                        invalidRange ? 'border-[#dc2626]' : ''
                      }`}
                    />
                  </div>
                </div>

                {invalidRange && (
                  <p className="mt-2 text-xs font-medium text-[#dc2626]">
                    Resolution target must be ≥ response target.
                  </p>
                )}

                {isAdmin && (
                  <button
                    type="button"
                    disabled={savingPriority === policy.priority || invalidRange}
                    onClick={() => handleSave(policy.priority)}
                    className="mt-4 inline-flex items-center gap-2 rounded-[10px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1d4ed8] disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingPriority === policy.priority ? 'Saving...' : 'Save Policy'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] text-[#64748b]">
          Note: SLA deadlines are calculated using elapsed calendar hours from incident creation
          (stored in UTC, displayed in your browser timezone).
        </p>
      </div>

      {/* At-Risk & Breached Queue */}
      <div className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-xs">
        <div className="border-b border-[#e2e8f0] px-5 py-4">
          <h2 className="text-sm font-semibold text-[#0f172a]">
            At-Risk & Breached Active Incidents ({attentionList.length})
          </h2>
          <p className="text-xs text-[#64748b]">
            Sorted by soonest resolution deadline across your accessible tickets (latest 50).
          </p>
        </div>

        {attentionList.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No SLA breaches or at-risk tickets"
              description="All active accessible incidents are currently on track."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f8fafc] text-[11px] font-semibold tracking-wider text-[#64748b] uppercase">
                <tr>
                  <th className="px-5 py-3">Incident</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">SLA</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Remaining</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0]">
                {attentionList.map((inc) => {
                  const isBreached = inc.sla?.status === 'breached';
                  return (
                    <tr
                      key={inc._id}
                      className={`transition hover:bg-[#eff6ff]/60 ${
                        isBreached ? 'border-l-2 border-l-[#dc2626]' : 'border-l-2 border-l-[#d97706]'
                      }`}
                    >
                      <td className="px-5 py-3">
                        <Link
                          to={`/incidents/${inc._id}`}
                          className="font-mono text-xs font-semibold text-[#2563eb] hover:underline"
                        >
                          {inc.incidentId}
                        </Link>
                        <p className="max-w-xs truncate text-xs text-[#0f172a]">{inc.title}</p>
                      </td>
                      <td className="px-4 py-3">
                        <PriorityBadge priority={inc.priority} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={inc.status} />
                      </td>
                      <td className="px-4 py-3">
                        <SlaBadge status={inc.sla?.status} />
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap text-[#64748b]">
                        {formatDateTime(inc.dueDate)}
                      </td>
                      <td
                        className={`px-4 py-3 text-xs font-semibold whitespace-nowrap ${
                          isBreached ? 'text-[#dc2626]' : 'text-[#d97706]'
                        }`}
                      >
                        {formatRemainingTime(inc.dueDate)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          to={`/incidents/${inc._id}`}
                          className="inline-flex rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-1 text-xs font-medium text-[#0f172a] transition hover:border-blue-200 hover:bg-[#eff6ff] hover:text-[#2563eb]"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
