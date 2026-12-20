import { Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PriorityBadge, SlaBadge, StatusBadge } from '../components/common/Badges.jsx';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { EmptyState, ErrorState, PageSkeleton, Pagination } from '../components/common/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { incidentService } from '../services/incidentService.js';
import { userService } from '../services/userService.js';
import {
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  PRIORITY_LABELS,
  STATUS_LABELS,
  formatDate,
  getErrorMessage,
} from '../utils/formatters.js';

export const IncidentsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isAdmin = user?.role === 'admin';

  const initialSearch = searchParams.get('search') || '';
  const initialStatus = searchParams.get('status') || '';
  const initialPriority = searchParams.get('priority') || '';
  const rawSortBy = searchParams.get('sortBy');
  const rawSortOrder = searchParams.get('sortOrder');
  const initialSortBy = rawSortBy === 'priority' ? 'priority' : 'createdAt';
  const initialSortOrder = rawSortOrder === 'asc' ? 'asc' : 'desc';

  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [filters, setFilters] = useState({
    search: initialSearch,
    status: initialStatus,
    priority: initialPriority,
    category: '',
    department: '',
    assignedEngineer: '',
    from: '',
    to: '',
    sortBy: initialSortBy,
    sortOrder: initialSortOrder,
    page: 1,
    limit: 10,
  });
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [departmentInput, setDepartmentInput] = useState('');

  useEffect(() => {
    const q = searchParams.get('search') || '';
    const st = searchParams.get('status') || '';
    const pr = searchParams.get('priority') || '';
    const sb = searchParams.get('sortBy') === 'priority' ? 'priority' : 'createdAt';
    const so = searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc';
    if (
      q !== filters.search ||
      st !== filters.status ||
      pr !== filters.priority ||
      sb !== filters.sortBy ||
      so !== filters.sortOrder
    ) {
      setSearchInput(q);
      setFilters((prev) => ({
        ...prev,
        search: q,
        status: st,
        priority: pr,
        sortBy: sb,
        sortOrder: so,
        page: 1,
      }));
    }
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    userService
      .listEngineers()
      .then((list) => {
        if (active) setEngineers(list);
      })
      .catch(() => {
        // Non-critical filter dropdown
      });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await incidentService.list(filters);
      setIncidents(result.incidents);
      setPagination(result.pagination);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load incidents.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({
      ...prev,
      search: searchInput.trim(),
      department: departmentInput.trim(),
      page: 1,
    }));
  };

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const activeFilterCount = [
    filters.search,
    filters.status,
    filters.priority,
    filters.category,
    filters.department,
    filters.assignedEngineer,
    filters.from,
    filters.to,
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearchInput('');
    setDepartmentInput('');
    setFilters((prev) => ({
      ...prev,
      search: '',
      status: '',
      priority: '',
      category: '',
      department: '',
      assignedEngineer: '',
      from: '',
      to: '',
      page: 1,
    }));
    navigate('/incidents', { replace: true });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          user?.role === 'employee'
            ? 'My Incidents'
            : user?.role === 'engineer'
              ? 'My Assigned Work'
              : 'Incident Management'
        }
        description="Search, filter, track SLAs, and manage IT support incidents."
        actions={
          <Link
            to="/incidents/new"
            className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-[#2563eb] px-4 text-xs font-semibold text-white transition hover:bg-[#1d4ed8]"
          >
            <Plus className="h-4 w-4" />
            Create Incident
          </Link>
        }
      />

      {/* Search & Filter Panel */}
      <div className="dd-card p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-12">
          <form onSubmit={handleSearchSubmit} className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748b]" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search ID or title..."
              aria-label="Search incidents by ID or title"
              className="dd-input h-10 w-full pr-3 pl-9 text-sm"
            />
          </form>

          <select
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value)}
            aria-label="Filter by status"
            className="dd-input h-10 px-3 text-sm lg:col-span-2"
          >
            <option value="">All Statuses</option>
            {INCIDENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>

          <select
            value={filters.priority}
            onChange={(e) => updateFilter('priority', e.target.value)}
            aria-label="Filter by priority"
            className="dd-input h-10 px-3 text-sm lg:col-span-2"
          >
            <option value="">All Priorities</option>
            {INCIDENT_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </option>
            ))}
          </select>

          <select
            value={`${filters.sortBy}:${filters.sortOrder}`}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split(':');
              setFilters((prev) => ({ ...prev, sortBy, sortOrder, page: 1 }));
            }}
            aria-label="Sort incidents"
            className="dd-input h-10 px-3 text-sm lg:col-span-2"
          >
            <option value="createdAt:desc">Newest First</option>
            <option value="createdAt:asc">Oldest First</option>
            <option value="priority:desc">Highest Priority</option>
            <option value="priority:asc">Lowest Priority</option>
          </select>

          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] border px-3 text-xs font-semibold transition lg:col-span-2 ${
              showAdvanced
                ? 'border-blue-200 bg-[#eff6ff] text-[#2563eb]'
                : 'border-[#e2e8f0] bg-white text-[#0f172a] hover:bg-[#eff6ff] hover:text-[#2563eb]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
          </button>
        </div>

        {/* Collapsible Advanced Filters */}
        {showAdvanced && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#e2e8f0] pt-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label
                htmlFor="filter-category"
                className="mb-1 block text-[11px] font-medium text-[#64748b]"
              >
                Category
              </label>
              <select
                id="filter-category"
                value={filters.category}
                onChange={(e) => updateFilter('category', e.target.value)}
                className="dd-input h-9 w-full px-3 text-xs"
              >
                <option value="">All Categories</option>
                {INCIDENT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-department"
                className="mb-1 block text-[11px] font-medium text-[#64748b]"
              >
                Department
              </label>
              <input
                id="filter-department"
                type="text"
                value={departmentInput}
                onChange={(e) => setDepartmentInput(e.target.value)}
                onBlur={() => updateFilter('department', departmentInput.trim())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    updateFilter('department', departmentInput.trim());
                  }
                }}
                placeholder="e.g., Engineering"
                className="dd-input h-9 w-full px-3 text-xs"
              />
            </div>

            {isAdmin && (
              <div>
                <label
                  htmlFor="filter-engineer"
                  className="mb-1 block text-[11px] font-medium text-[#64748b]"
                >
                  Assigned Engineer
                </label>
                <select
                  id="filter-engineer"
                  value={filters.assignedEngineer}
                  onChange={(e) => updateFilter('assignedEngineer', e.target.value)}
                  className="dd-input h-9 w-full px-3 text-xs"
                >
                  <option value="">Anyone</option>
                  {engineers.map((eng) => (
                    <option key={eng._id} value={eng._id}>
                      {eng.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label
                htmlFor="filter-from"
                className="mb-1 block text-[11px] font-medium text-[#64748b]"
              >
                Created From
              </label>
              <input
                id="filter-from"
                type="date"
                value={filters.from}
                onChange={(e) => updateFilter('from', e.target.value)}
                className="dd-input h-9 w-full px-3 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="filter-to"
                className="mb-1 block text-[11px] font-medium text-[#64748b]"
              >
                Created To
              </label>
              <input
                id="filter-to"
                type="date"
                value={filters.to}
                onChange={(e) => updateFilter('to', e.target.value)}
                className="dd-input h-9 w-full px-3 text-xs"
              />
            </div>
          </div>
        )}

        {activeFilterCount > 0 && (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#64748b] transition hover:bg-[#eff6ff] hover:text-[#2563eb]"
            >
              <X className="h-3.5 w-3.5" />
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {/* Data Table */}
      {loading ? (
        <PageSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={loadIncidents} />
      ) : incidents.length === 0 ? (
        <EmptyState
          title="No incidents match your filters"
          description="Try clearing filters or create a new support incident."
          action={
            <Link
              to="/incidents/new"
              className="rounded-[10px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
            >
              Create Incident
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f8fafc] text-[11px] font-semibold tracking-wider text-[#64748b] uppercase">
                <tr>
                  <th className="px-5 py-3">Incident</th>
                  <th className="hidden px-4 py-3 md:table-cell">Requester</th>
                  <th className="hidden px-4 py-3 lg:table-cell">Assigned</th>
                  <th className="hidden px-4 py-3 xl:table-cell">Department</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">SLA</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Created</th>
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
                        <p className="max-w-[210px] truncate text-xs text-[#0f172a]">{inc.title}</p>
                      </td>
                      <td className="hidden px-4 py-3.5 text-xs text-[#64748b] md:table-cell">
                        {inc.reporter?.name || '—'}
                      </td>
                      <td className="hidden px-4 py-3.5 text-xs text-[#64748b] lg:table-cell">
                        {inc.assignedEngineer?.name || (
                          <span className="text-slate-400 italic">Unassigned</span>
                        )}
                      </td>
                      <td className="hidden px-4 py-3.5 text-xs text-[#64748b] xl:table-cell">
                        {inc.department}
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
                      <td className="hidden px-4 py-3.5 text-xs whitespace-nowrap text-[#64748b] sm:table-cell">
                        {formatDate(inc.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/incidents/${inc._id}`}
                          className="inline-flex items-center rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-1 text-xs font-medium text-[#0f172a] transition hover:border-blue-200 hover:bg-[#eff6ff] hover:text-[#2563eb]"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            pagination={pagination}
            onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
          />
        </div>
      )}
    </div>
  );
};
