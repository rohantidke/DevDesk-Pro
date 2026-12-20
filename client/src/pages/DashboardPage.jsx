import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  FolderKanban,
  Plus,
  ShieldCheck,
  Ticket,
  Timer,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PriorityBadge, SlaBadge, StatusBadge } from '../components/common/Badges.jsx';
import { StatCard } from '../components/common/StatCard.jsx';
import { EmptyState, ErrorState, PageSkeleton } from '../components/common/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { dashboardService } from '../services/dashboardService.js';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  formatDate,
  formatDateTime,
  formatRelativeTime,
  getErrorMessage,
} from '../utils/formatters.js';

const PRIORITY_COLORS = {
  low: '#94a3b8',
  medium: '#2563eb',
  high: '#d97706',
  critical: '#dc2626',
};

const CHART_GRID = '#e2e8f0';
const CHART_TICK = '#64748b';
const TOOLTIP_STYLE = {
  backgroundColor: '#ffffff',
  borderColor: '#e2e8f0',
  borderRadius: '10px',
  fontSize: '12px',
  color: '#0f172a',
  boxShadow: '0 4px 12px rgb(15 23 42 / 0.08)',
};

const DATE_RANGES = [
  { label: 'All time', value: '' },
  { label: '7d', value: '7' },
  { label: '30d', value: '30' },
  { label: '90d', value: '90' },
];

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const QuickActionCard = ({ to, icon: Icon, title, description, accent = 'blue' }) => {
  const accents = {
    blue: 'bg-[#eff6ff] text-[#2563eb]',
    emerald: 'bg-emerald-50 text-[#16a34a]',
    amber: 'bg-amber-50 text-[#d97706]',
    slate: 'bg-[#f8fafc] text-[#0f172a] ring-1 ring-[#e2e8f0]',
  };

  return (
    <Link
      to={to}
      className="group dd-card flex items-center gap-3.5 p-4 transition hover:-translate-y-0.5 hover:border-blue-200 hover:bg-[#eff6ff]/30 hover:shadow-sm"
    >
      <div className={`shrink-0 rounded-[10px] p-2.5 ${accents[accent] || accents.blue}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[#0f172a]">{title}</p>
        <p className="truncate text-xs text-[#64748b]">{description}</p>
      </div>
      <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#2563eb]" />
    </Link>
  );
};

const RecentIncidentsTable = ({ incidents, title }) => (
  <div className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-xs">
    <div className="flex items-center justify-between border-b border-[#e2e8f0] px-5 py-4">
      <div>
        <h2 className="text-sm font-semibold text-[#0f172a]">{title}</h2>
        <p className="text-xs text-[#64748b]">Latest tickets synchronized from MongoDB</p>
      </div>
      <Link
        to="/incidents"
        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563eb] hover:underline"
      >
        View all
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
    {!incidents?.length ? (
      <div className="p-6">
        <EmptyState
          title="No incidents in this period"
          description="Try widening the date range or create a new support incident."
        />
      </div>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#f8fafc] text-[11px] font-semibold tracking-wider text-[#64748b] uppercase">
            <tr>
              <th className="px-5 py-3">Incident</th>
              <th className="hidden px-4 py-3 md:table-cell">Requester</th>
              <th className="hidden px-4 py-3 lg:table-cell">Assigned</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">SLA</th>
              <th className="hidden px-4 py-3 sm:table-cell">Due Date</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2e8f0]">
            {incidents.map((inc) => {
              const isUrgent =
                inc.sla?.isOverdue ||
                (inc.priority === 'critical' &&
                  inc.status !== 'resolved' &&
                  inc.status !== 'closed');
              const isHigh =
                !isUrgent &&
                inc.priority === 'high' &&
                inc.status !== 'resolved' &&
                inc.status !== 'closed';
              return (
                <tr
                  key={inc._id}
                  className={`transition hover:bg-[#eff6ff]/60 ${
                    isUrgent
                      ? 'border-l-2 border-l-[#dc2626]'
                      : isHigh
                        ? 'border-l-2 border-l-[#d97706]'
                        : 'border-l-2 border-l-transparent'
                  }`}
                >
                  <td className="px-5 py-3.5">
                    <Link
                      to={`/incidents/${inc._id}`}
                      className="font-mono text-xs font-semibold text-[#2563eb] hover:underline"
                    >
                      {inc.incidentId}
                    </Link>
                    <p className="max-w-[200px] truncate text-xs text-[#0f172a]">{inc.title}</p>
                  </td>
                  <td className="hidden px-4 py-3.5 text-xs text-[#64748b] md:table-cell">
                    {inc.reporter?.name || '—'}
                  </td>
                  <td className="hidden px-4 py-3.5 text-xs text-[#64748b] lg:table-cell">
                    {inc.assignedEngineer?.name || (
                      <span className="text-slate-400 italic">Unassigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <PriorityBadge priority={inc.priority} />
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={inc.status} />
                  </td>
                  <td className="px-4 py-3.5">
                    <SlaBadge status={inc.sla?.status || 'on_track'} />
                  </td>
                  <td
                    className={`hidden px-4 py-3.5 text-xs whitespace-nowrap sm:table-cell ${
                      inc.sla?.isOverdue ? 'font-semibold text-[#dc2626]' : 'text-[#64748b]'
                    }`}
                    title={formatDateTime(inc.dueDate)}
                  >
                    {formatDate(inc.dueDate)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      to={`/incidents/${inc._id}`}
                      className="inline-flex items-center rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-1 text-xs font-medium text-[#0f172a] transition hover:border-blue-200 hover:bg-[#eff6ff] hover:text-[#2563eb]"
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
);

const RecentActivityTimeline = ({ activity }) => (
  <div className="dd-card flex flex-col">
    <div className="border-b border-[#e2e8f0] px-5 py-4">
      <h2 className="text-sm font-semibold text-[#0f172a]">Recent Activity</h2>
      <p className="text-xs text-[#64748b]">Live audit trail events</p>
    </div>
    {!activity?.length ? (
      <p className="p-6 text-sm text-[#64748b]">No activity recorded yet.</p>
    ) : (
      <ol className="flex-1 space-y-4 p-5">
        {activity.map((entry) => (
          <li key={entry._id} className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#eff6ff] text-[11px] font-semibold text-[#2563eb]">
              {entry.user?.name?.charAt(0)?.toUpperCase() || 'S'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs leading-relaxed text-[#0f172a]">{entry.description}</p>
              <p
                className="mt-0.5 text-[11px] text-[#64748b]"
                title={formatDateTime(entry.createdAt)}
              >
                {entry.incident?.incidentId && (
                  <Link
                    to={`/incidents/${entry.incident._id || entry.incident}`}
                    className="mr-1.5 font-mono font-semibold text-[#2563eb] hover:underline"
                  >
                    {entry.incident.incidentId}
                  </Link>
                )}
                <span>{entry.user?.name || 'System'}</span> · {formatRelativeTime(entry.createdAt)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    )}
  </div>
);

export const DashboardPage = () => {
  const { user } = useAuth();
  const [days, setDays] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await dashboardService.get(days || null);
      setData(result);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading && !data) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const summary = data?.summary || {};
  const role = data?.role || user?.role;
  const firstName = user?.name?.split(' ')[0] || 'User';
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const statusChartData = (data?.statusBreakdown || []).map((row) => ({
    name: STATUS_LABELS[row.status] || row.status,
    count: row.count,
  }));
  const priorityChartData = (data?.priorityBreakdown || []).map((row) => ({
    name: PRIORITY_LABELS[row.priority] || row.priority,
    key: row.priority,
    count: row.count,
  }));
  const departmentChartData = (data?.departmentBreakdown || []).map((row) => ({
    name: row.department || 'General',
    count: row.count,
  }));
  const trendChartData = (data?.incidentTrends || []).map((row) => ({
    date: row.date.slice(5),
    count: row.count,
  }));
  const workloadChartData = data?.engineerWorkload || [];
  const compliance = summary.slaCompliancePercent;

  return (
    <div className="space-y-6">
      {/* Executive Pure White Header */}
      <div className="rounded-[14px] border border-[#e2e8f0] bg-[#f8fafc] p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-[#2563eb] uppercase">
              {today}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#0f172a]">
              {getGreeting()}, {firstName}
            </h1>
            <p className="mt-1 text-sm text-[#64748b]">
              {role === 'admin' && 'Real-time overview of incidents, team workload, and SLA performance.'}
              {role === 'engineer' && 'Track your assigned queue, priorities, and resolution deadlines.'}
              {role === 'employee' && 'Monitor your submitted IT support requests and latest updates.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Date range filter"
              className="inline-flex rounded-[10px] border border-[#e2e8f0] bg-white p-1"
            >
              {DATE_RANGES.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setDays(opt.value)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    days === opt.value
                      ? 'bg-[#eff6ff] text-[#2563eb]'
                      : 'text-[#64748b] hover:text-[#0f172a]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <Link
              to="/incidents/new"
              className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-[#2563eb] px-4 text-xs font-semibold text-white transition hover:bg-[#1d4ed8]"
            >
              <Plus className="h-4 w-4" />
              Create Incident
            </Link>
          </div>
        </div>
      </div>

      {/* Role-based KPI Cards */}
      {role === 'admin' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total Incidents" value={summary.totalIncidents} icon={Ticket} tone="navy" to="/incidents" />
          <StatCard title="Open / Active" value={summary.openIncidents} icon={FolderKanban} tone="blue" to="/incidents?status=open" />
          <StatCard title="In Progress" value={summary.inProgressIncidents} icon={Wrench} tone="blue" to="/incidents?status=in_progress" />
          <StatCard title="Resolved" value={summary.resolvedIncidents} icon={CheckCircle2} tone="emerald" to="/incidents?status=resolved" />
          <StatCard title="Critical Active" value={summary.criticalIncidents} icon={AlertCircle} tone="amber" to="/incidents?priority=critical" />
          <StatCard title="Overdue SLA" value={summary.overdueIncidents} icon={Clock} tone="red" to="/analytics" />
          <StatCard
            title="Avg Resolution"
            value={
              summary.avgResolutionHours === null || summary.avgResolutionHours === undefined
                ? '—'
                : `${summary.avgResolutionHours}h`
            }
            icon={Timer}
            tone="blue"
            to="/analytics"
            subtitle={summary.avgResolutionHours == null ? 'No resolved tickets yet' : 'Calendar hours'}
          />
          <StatCard
            title="SLA Compliance"
            value={compliance === null || compliance === undefined ? '—' : `${compliance}%`}
            icon={ShieldCheck}
            tone="emerald"
            to="/analytics"
            subtitle={compliance == null ? 'No resolved tickets yet' : 'Met within due date'}
          />
        </div>
      )}

      {role === 'engineer' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <StatCard title="Assigned" value={summary.assignedIncidents} icon={UserCheck} tone="blue" to="/incidents" />
          <StatCard title="Pending" value={summary.pendingIncidents} icon={Clock} tone="amber" to="/incidents?status=pending" />
          <StatCard title="In Progress" value={summary.inProgressIncidents} icon={Wrench} tone="blue" to="/incidents?status=in_progress" />
          <StatCard title="High / Critical" value={summary.highPriorityIncidents} icon={AlertCircle} tone="amber" to="/incidents?priority=high" />
          <StatCard title="Overdue" value={summary.overdueIncidents} icon={AlertCircle} tone="red" to="/incidents?sortBy=priority&sortOrder=desc" />
          <StatCard title="Resolved" value={summary.resolvedIncidents} icon={CheckCircle2} tone="emerald" to="/incidents?status=resolved" />
        </div>
      )}

      {role === 'employee' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="My Requests" value={summary.myIncidents} icon={Ticket} tone="blue" to="/incidents" />
          <StatCard title="Open / Active" value={summary.openRequests} icon={Clock} tone="amber" to="/incidents?status=open" />
          <StatCard title="Resolved" value={summary.resolvedRequests} icon={CheckCircle2} tone="emerald" to="/incidents?status=resolved" />
        </div>
      )}

      {/* Quick Action Cards */}
      <div
        className={`grid grid-cols-1 gap-3 ${
          role === 'admin' ? 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5' : 'sm:grid-cols-3'
        }`}
      >
        <QuickActionCard
          to="/incidents/new"
          icon={Plus}
          title="Create Incident"
          description="Log a new IT ticket"
          accent="blue"
        />
        <QuickActionCard
          to="/incidents"
          icon={Ticket}
          title={role === 'employee' ? 'My Incidents' : role === 'engineer' ? 'My Assigned Work' : 'View Incidents'}
          description="Browse & filter queue"
          accent="blue"
        />
        <QuickActionCard
          to="/sla"
          icon={Clock}
          title="Check SLA"
          description="Targets & policies"
          accent="amber"
        />
        {role === 'admin' && (
          <>
            <QuickActionCard
              to="/users"
              icon={Users}
              title="Manage Users"
              description={`${summary.totalEmployees ?? 0} emp · ${summary.totalEngineers ?? 0} eng`}
              accent="slate"
            />
            <QuickActionCard
              to="/analytics"
              icon={BarChart3}
              title="View Reports"
              description="SLA & CSV export"
              accent="emerald"
            />
          </>
        )}
      </div>

      {/* Charts */}
      {(role === 'admin' || role === 'engineer') && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {role === 'admin' && (
            <div className="dd-card p-5 lg:col-span-2">
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-[#0f172a]">Incident Volume Trend</h2>
                <p className="text-xs text-[#64748b]">
                  Daily created incidents ({days ? `last ${days} days` : 'last 30 days'})
                </p>
              </div>
              {trendChartData.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#64748b]">
                  No incidents recorded in this time window.
                </p>
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendChartData}>
                      <defs>
                        <linearGradient id="ddTrendFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.18} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: CHART_TICK }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: CHART_TICK }} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Area
                        type="monotone"
                        dataKey="count"
                        name="Incidents"
                        stroke="#2563eb"
                        strokeWidth={2}
                        fill="url(#ddTrendFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {role === 'admin' && (
            <div className="dd-card p-5">
              <h2 className="mb-4 text-sm font-semibold text-[#0f172a]">Status Distribution</h2>
              {statusChartData.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#64748b]">No incident data yet.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: CHART_TICK }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: CHART_TICK }} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="count" name="Tickets" fill="#2563eb" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          <div className={`dd-card p-5 ${role === 'engineer' ? 'lg:col-span-2' : ''}`}>
            <h2 className="mb-4 text-sm font-semibold text-[#0f172a]">Priority Breakdown</h2>
            {priorityChartData.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#64748b]">No incident data yet.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={priorityChartData}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {priorityChartData.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={PRIORITY_COLORS[entry.key] || '#2563eb'}
                        />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#64748b' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {role === 'admin' && (
            <div className="dd-card p-5">
              <h2 className="mb-4 text-sm font-semibold text-[#0f172a]">Incidents by Department</h2>
              {departmentChartData.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#64748b]">No department data yet.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={departmentChartData} layout="vertical" margin={{ left: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: CHART_TICK }} />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={100}
                        tick={{ fontSize: 11, fill: CHART_TICK }}
                      />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="count" name="Tickets" fill="#2563eb" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {role === 'admin' && (
            <div className="dd-card p-5">
              <h2 className="mb-4 text-sm font-semibold text-[#0f172a]">SLA & Engineer Workload</h2>
              <div className="mb-5 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#64748b]">SLA Compliance Rate</span>
                  <span className="font-semibold text-[#0f172a]">
                    {compliance == null ? 'No resolved tickets' : `${compliance}%`}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-[#16a34a] transition-all duration-300"
                    style={{ width: `${compliance ?? 0}%` }}
                  />
                </div>
              </div>
              {workloadChartData.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#64748b]">
                  No active engineer assignments yet.
                </p>
              ) : (
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={workloadChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: CHART_TICK }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: CHART_TICK }} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="activeCount" name="Active Incidents" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Recent Incidents Table + Activity Timeline */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className={role === 'engineer' ? 'xl:col-span-3' : 'xl:col-span-2'}>
          <RecentIncidentsTable
            incidents={role === 'engineer' ? data?.recentAssignments : data?.recentIncidents}
            title={
              role === 'admin'
                ? 'Recent Incidents'
                : role === 'engineer'
                  ? 'Recent Assignments'
                  : 'My Recent Requests'
            }
          />
        </div>
        {role !== 'engineer' && <RecentActivityTimeline activity={data?.recentActivity} />}
      </div>
    </div>
  );
};
