import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FolderKanban,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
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
import { PageHeader } from '../components/common/PageHeader.jsx';
import { StatCard } from '../components/common/StatCard.jsx';
import { ErrorState, PageSkeleton } from '../components/common/States.jsx';
import { dashboardService } from '../services/dashboardService.js';
import {
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  PRIORITY_LABELS,
  STATUS_LABELS,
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

const EMPTY_FILTERS = {
  days: '',
  department: '',
  priority: '',
  status: '',
};

export const AnalyticsPage = () => {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await dashboardService.get(filters);
      setData(result);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load analytics.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const hasFilters = Boolean(
    filters.days || filters.department || filters.priority || filters.status,
  );

  if (loading && !data) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadAnalytics} />;

  const summary = data?.summary || {};
  const compliance = summary.slaCompliancePercent;
  const departments = data?.availableDepartments || [];

  const statusData = (data?.statusBreakdown || []).map((row) => ({
    name: STATUS_LABELS[row.status] || row.status,
    count: row.count,
  }));
  const priorityData = (data?.priorityBreakdown || []).map((row) => ({
    name: PRIORITY_LABELS[row.priority] || row.priority,
    key: row.priority,
    count: row.count,
  }));
  const categoryData = (data?.categoryBreakdown || []).map((row) => ({
    name: row.category,
    count: row.count,
  }));
  const departmentData = (data?.departmentBreakdown || []).map((row) => ({
    name: row.department || 'General',
    count: row.count,
  }));
  const trendData = (data?.incidentTrends || []).map((row) => ({
    date: row.date.slice(5),
    count: row.count,
  }));
  const workloadData = data?.engineerWorkload || [];

  const handleExportCsv = () => {
    const rows = [
      ['Report Metadata', 'Generated At', new Date().toISOString()],
      ['Filter', 'Date Range', filters.days ? `Last ${filters.days} days` : 'All time'],
      ['Filter', 'Department', filters.department || 'All'],
      ['Filter', 'Priority', filters.priority || 'All'],
      ['Filter', 'Status', filters.status || 'All'],
      [],
      ['Section', 'Metric / Label', 'Value'],
      ['Summary', 'Total Incidents', summary.totalIncidents ?? 0],
      ['Summary', 'Open / Active', summary.openIncidents ?? 0],
      ['Summary', 'In Progress', summary.inProgressIncidents ?? 0],
      ['Summary', 'Resolved', summary.resolvedIncidents ?? 0],
      ['Summary', 'Overdue SLA', summary.overdueIncidents ?? 0],
      ['Summary', 'SLA Compliance (%)', compliance ?? 'N/A'],
      ['Summary', 'Avg Resolution (hrs)', summary.avgResolutionHours ?? 'N/A'],
      ...trendData.map((r) => ['Daily Trend', r.date, r.count]),
      ...statusData.map((r) => ['Status', r.name, r.count]),
      ...priorityData.map((r) => ['Priority', r.name, r.count]),
      ...departmentData.map((r) => ['Department', r.name, r.count]),
      ...categoryData.map((r) => ['Category', r.name, r.count]),
      ...workloadData.map((r) => ['Engineer Workload', r.name, r.activeCount]),
    ];

    const csv = rows
      .map((cols) => cols.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `devdesk-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description="Real-time MongoDB aggregations across incidents, SLAs, departments, and engineer workload."
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-[#e2e8f0] bg-white px-3.5 text-xs font-semibold text-[#0f172a] transition hover:bg-[#eff6ff] hover:text-[#2563eb]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-[#2563eb] px-3.5 text-xs font-semibold text-white transition hover:bg-[#1d4ed8]"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        }
      />

      {/* Multi-facet Filter Bar */}
      <div className="dd-card p-4 print:hidden">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="analytics-days" className="mb-1 block text-[11px] font-medium text-[#64748b]">
              Date Range
            </label>
            <select
              id="analytics-days"
              value={filters.days}
              onChange={(e) => setFilters((p) => ({ ...p, days: e.target.value }))}
              className="dd-input h-9 w-full px-3 text-xs"
            >
              <option value="">All time</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
          </div>

          <div>
            <label htmlFor="analytics-department" className="mb-1 block text-[11px] font-medium text-[#64748b]">
              Department
            </label>
            <select
              id="analytics-department"
              value={filters.department}
              onChange={(e) => setFilters((p) => ({ ...p, department: e.target.value }))}
              className="dd-input h-9 w-full px-3 text-xs"
            >
              <option value="">All departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="analytics-priority" className="mb-1 block text-[11px] font-medium text-[#64748b]">
              Priority
            </label>
            <select
              id="analytics-priority"
              value={filters.priority}
              onChange={(e) => setFilters((p) => ({ ...p, priority: e.target.value }))}
              className="dd-input h-9 w-full px-3 text-xs"
            >
              <option value="">All priorities</option>
              {INCIDENT_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {PRIORITY_LABELS[priority]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="analytics-status" className="mb-1 block text-[11px] font-medium text-[#64748b]">
              Status
            </label>
            <select
              id="analytics-status"
              value={filters.status}
              onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
              className="dd-input h-9 w-full px-3 text-xs"
            >
              <option value="">All statuses</option>
              {INCIDENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
        </div>
        {hasFilters && (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => setFilters(EMPTY_FILTERS)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#64748b] transition hover:bg-[#eff6ff] hover:text-[#2563eb]"
            >
              <X className="h-3.5 w-3.5" />
              Reset filters
            </button>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard title="Total" value={summary.totalIncidents} icon={BarChart3} tone="navy" />
        <StatCard title="Active" value={summary.openIncidents} icon={FolderKanban} tone="blue" />
        <StatCard title="Resolved" value={summary.resolvedIncidents} icon={CheckCircle2} tone="emerald" />
        <StatCard title="Overdue SLA" value={summary.overdueIncidents} icon={AlertCircle} tone="red" />
        <StatCard
          title="Avg Resolution"
          value={summary.avgResolutionHours == null ? '—' : `${summary.avgResolutionHours}h`}
          icon={Clock}
          tone="blue"
        />
        <StatCard
          title="SLA Compliance"
          value={compliance == null ? '—' : `${compliance}%`}
          icon={ShieldCheck}
          tone="emerald"
        />
      </div>

      {/* SLA Progress */}
      <div className="dd-card p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#0f172a]">SLA Resolution Compliance</h2>
            <p className="text-xs text-[#64748b]">
              Percentage of resolved/closed incidents completed within their due date.
            </p>
          </div>
          <span className="text-lg font-semibold text-[#0f172a]">
            {compliance == null ? 'No resolved data' : `${compliance}%`}
          </span>
        </div>
        <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#16a34a] transition-all duration-300"
            style={{ width: `${compliance ?? 0}%` }}
          />
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="dd-card p-5 lg:col-span-2">
          <h2 className="mb-1 text-sm font-semibold text-[#0f172a]">Incident Volume Trend</h2>
          <p className="mb-4 text-xs text-[#64748b]">
            Daily created incidents ({filters.days ? `last ${filters.days} days` : 'last 30 days'})
          </p>
          {trendData.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#64748b]">
              No incidents match the selected filters.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="analyticsTrendFill" x1="0" y1="0" x2="0" y2="1">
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
                    fill="url(#analyticsTrendFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="dd-card p-5">
          <h2 className="mb-4 text-sm font-semibold text-[#0f172a]">Incidents by Status</h2>
          {statusData.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#64748b]">No data yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: CHART_TICK }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: CHART_TICK }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px', color: '#64748b' }} />
                  <Bar dataKey="count" name="Tickets" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="dd-card p-5">
          <h2 className="mb-4 text-sm font-semibold text-[#0f172a]">Incidents by Priority</h2>
          {priorityData.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#64748b]">No data yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={priorityData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    innerRadius={52}
                    outerRadius={84}
                    paddingAngle={2}
                  >
                    {priorityData.map((entry) => (
                      <Cell key={entry.key} fill={PRIORITY_COLORS[entry.key] || '#2563eb'} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px', color: '#64748b' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="dd-card p-5">
          <h2 className="mb-4 text-sm font-semibold text-[#0f172a]">Department-wise Incidents</h2>
          {departmentData.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#64748b]">No data yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={departmentData} layout="vertical" margin={{ left: 16 }}>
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

        <div className="dd-card p-5">
          <h2 className="mb-4 text-sm font-semibold text-[#0f172a]">Category Distribution</h2>
          {categoryData.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#64748b]">No data yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: CHART_TICK }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tick={{ fontSize: 11, fill: CHART_TICK }}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="count" name="Tickets" fill="#3b82f6" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="dd-card p-5 lg:col-span-2">
          <h2 className="mb-4 text-sm font-semibold text-[#0f172a]">Active Engineer Workload</h2>
          {workloadData.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#64748b]">
              No active assignments match the selected filters.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workloadData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: CHART_TICK }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: CHART_TICK }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px', color: '#64748b' }} />
                  <Bar
                    dataKey="activeCount"
                    name="Active Incidents"
                    fill="#2563eb"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
