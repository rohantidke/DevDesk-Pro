import { Eye, Pencil, Plus, Search, UserCheck, UserX, Users, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { RoleBadge } from '../components/common/Badges.jsx';
import { Modal } from '../components/common/Modal.jsx';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { StatCard } from '../components/common/StatCard.jsx';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageSkeleton,
  Pagination,
} from '../components/common/States.jsx';
import { Drawer } from '../components/ui/Drawer.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { userService } from '../services/userService.js';
import { formatDate, formatDateTime, getErrorMessage } from '../utils/formatters.js';

const EMPTY_USER = {
  name: '',
  email: '',
  password: '',
  role: 'engineer',
  department: 'IT Support',
  jobTitle: '',
};

const ActiveBadge = ({ isActive }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
      isActive
        ? 'border-emerald-200 bg-emerald-50 text-[#16a34a]'
        : 'border-red-200 bg-red-50 text-[#dc2626]'
    }`}
  >
    <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-[#16a34a]' : 'bg-[#dc2626]'}`} />
    {isActive ? 'Active' : 'Inactive'}
  </span>
);

export const UsersPage = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [deptInput, setDeptInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    role: '',
    department: '',
    isActive: '',
    page: 1,
    limit: 10,
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newUser, setNewUser] = useState(EMPTY_USER);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', department: '', jobTitle: '' });

  const [detailUser, setDetailUser] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await userService.list(filters);
      setUsers(result.users);
      setPagination(result.pagination);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load users.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({
      ...prev,
      search: searchInput.trim(),
      department: deptInput.trim(),
      page: 1,
    }));
  };

  const hasFilters = Boolean(
    filters.search || filters.role || filters.department || filters.isActive,
  );

  const clearFilters = () => {
    setSearchInput('');
    setDeptInput('');
    setFilters({ search: '', role: '', department: '', isActive: '', page: 1, limit: 10 });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await userService.create(newUser);
      toast.success('User created successfully.');
      setCreateOpen(false);
      setNewUser(EMPTY_USER);
      await loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create user.'));
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (target) => {
    setDetailUser(null);
    setEditTarget(target);
    setEditForm({
      name: target.name || '',
      department: target.department || 'General',
      jobTitle: target.jobTitle || '',
    });
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    try {
      await userService.update(editTarget._id, {
        name: editForm.name.trim(),
        department: editForm.department.trim() || 'General',
        jobTitle: editForm.jobTitle.trim(),
      });
      toast.success('User updated successfully.');
      setEditTarget(null);
      await loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update user.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (userId, role) => {
    try {
      await userService.update(userId, { role });
      toast.success('User role updated.');
      await loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update role.'));
    }
  };

  const handleConfirmToggleActive = async () => {
    if (!statusTarget) return;
    setSaving(true);
    try {
      await userService.update(statusTarget._id, { isActive: !statusTarget.isActive });
      toast.success(statusTarget.isActive ? 'User deactivated.' : 'User activated.');
      setStatusTarget(null);
      setDetailUser(null);
      await loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update account status.'));
    } finally {
      setSaving(false);
    }
  };

  const activeOnPage = users.filter((u) => u.isActive).length;
  const inactiveOnPage = users.length - activeOnPage;

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Administer employees, engineers, and platform administrators."
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-[#2563eb] px-4 text-xs font-semibold text-white transition hover:bg-[#1d4ed8]"
          >
            <Plus className="h-4 w-4" />
            Add User
          </button>
        }
      />

      {/* Real counts summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title={hasFilters ? 'Matching Users' : 'Total Users'}
          value={pagination?.total ?? 0}
          icon={Users}
          tone="blue"
        />
        <StatCard
          title="Active (this page)"
          value={activeOnPage}
          icon={UserCheck}
          tone="emerald"
        />
        <StatCard
          title="Inactive (this page)"
          value={inactiveOnPage}
          icon={UserX}
          tone="red"
        />
      </div>

      {/* Filters */}
      <div className="dd-card p-4">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748b]" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name or email..."
              aria-label="Search users by name or email"
              className="dd-input h-10 w-full pr-3 pl-9 text-sm"
            />
          </div>

          <input
            type="text"
            value={deptInput}
            onChange={(e) => setDeptInput(e.target.value)}
            onBlur={() => setFilters((prev) => ({ ...prev, department: deptInput.trim(), page: 1 }))}
            placeholder="Filter department..."
            aria-label="Filter by department"
            className="dd-input h-10 px-3 text-sm lg:col-span-3"
          />

          <select
            value={filters.role}
            onChange={(e) => setFilters((prev) => ({ ...prev, role: e.target.value, page: 1 }))}
            aria-label="Filter by role"
            className="dd-input h-10 px-3 text-sm lg:col-span-2"
          >
            <option value="">All Roles</option>
            <option value="admin">Admin</option>
            <option value="engineer">Engineer</option>
            <option value="employee">Employee</option>
          </select>

          <select
            value={filters.isActive}
            onChange={(e) => setFilters((prev) => ({ ...prev, isActive: e.target.value, page: 1 }))}
            aria-label="Filter by account status"
            className="dd-input h-10 px-3 text-sm lg:col-span-2"
          >
            <option value="">All Statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>

          <button
            type="submit"
            className="h-10 rounded-[10px] bg-[#2563eb] px-3 text-xs font-semibold text-white transition hover:bg-[#1d4ed8] lg:col-span-1"
          >
            Apply
          </button>
        </form>
        {hasFilters && (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#64748b] transition hover:bg-[#eff6ff] hover:text-[#2563eb]"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Directory Table */}
      {loading ? (
        <PageSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={loadUsers} />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" description="Try adjusting your search or filters." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f8fafc] text-[11px] font-semibold tracking-wider text-[#64748b] uppercase">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="hidden px-4 py-3 md:table-cell">Department</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="hidden px-4 py-3 lg:table-cell">Joined</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0]">
                {users.map((u) => {
                  const isSelf = String(u._id) === String(currentUser?._id);
                  return (
                    <tr key={u._id} className="transition hover:bg-[#eff6ff]/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eff6ff] text-xs font-semibold text-[#2563eb]">
                            {u.name?.charAt(0)?.toUpperCase() || 'U'}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#0f172a]">
                              {u.name}{' '}
                              {isSelf && (
                                <span className="text-xs font-normal text-[#64748b]">(You)</span>
                              )}
                            </p>
                            <p className="truncate text-xs text-[#64748b]">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-4 py-3.5 text-xs text-[#64748b] md:table-cell">
                        {u.department}
                      </td>
                      <td className="px-4 py-3.5">
                        {isSelf ? (
                          <RoleBadge role={u.role} />
                        ) : (
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u._id, e.target.value)}
                            aria-label={`Change role for ${u.name}`}
                            className="dd-input px-2 py-1 text-xs"
                          >
                            <option value="employee">Employee</option>
                            <option value="engineer">Engineer</option>
                            <option value="admin">Admin</option>
                          </select>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <ActiveBadge isActive={u.isActive} />
                      </td>
                      <td className="hidden px-4 py-3.5 text-xs whitespace-nowrap text-[#64748b] lg:table-cell">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailUser(u)}
                            className="rounded-lg border border-[#e2e8f0] bg-white p-1.5 text-[#64748b] transition hover:border-blue-200 hover:bg-[#eff6ff] hover:text-[#2563eb]"
                            title="View details"
                            aria-label={`View ${u.name}`}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            className="rounded-lg border border-[#e2e8f0] bg-white p-1.5 text-[#64748b] transition hover:border-blue-200 hover:bg-[#eff6ff] hover:text-[#2563eb]"
                            title="Edit user"
                            aria-label={`Edit ${u.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => setStatusTarget(u)}
                              className="rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-1 text-xs font-medium text-[#0f172a] transition hover:border-blue-200 hover:bg-[#eff6ff] hover:text-[#2563eb]"
                            >
                              {u.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                        </div>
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

      {/* User Details Drawer */}
      <Drawer
        open={Boolean(detailUser)}
        title="User Details"
        onClose={() => setDetailUser(null)}
      >
        {detailUser && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#2563eb] text-lg font-semibold text-white">
                {detailUser.name?.charAt(0)?.toUpperCase() || 'U'}
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-base font-semibold text-[#0f172a]">
                  {detailUser.name}
                </h3>
                <p className="truncate text-xs text-[#64748b]">{detailUser.email}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <RoleBadge role={detailUser.role} />
                  <ActiveBadge isActive={detailUser.isActive} />
                </div>
              </div>
            </div>

            <dl className="divide-y divide-[#e2e8f0] rounded-xl border border-[#e2e8f0] bg-[#f8fafc] text-sm">
              {[
                ['Department', detailUser.department || 'General'],
                ['Job Title', detailUser.jobTitle || '—'],
                ['Last Login', detailUser.lastLoginAt ? formatDateTime(detailUser.lastLoginAt) : 'Never'],
                ['Created', formatDateTime(detailUser.createdAt)],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 px-4 py-3 text-xs">
                  <dt className="text-[#64748b]">{label}</dt>
                  <dd className="font-medium text-[#0f172a]">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => openEditModal(detailUser)}
                className="w-full rounded-[10px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1d4ed8]"
              >
                Edit Profile Details
              </button>
              {String(detailUser._id) !== String(currentUser?._id) && (
                <button
                  type="button"
                  onClick={() => {
                    const target = detailUser;
                    setDetailUser(null);
                    setStatusTarget(target);
                  }}
                  className="w-full rounded-[10px] border border-[#e2e8f0] bg-white px-4 py-2 text-xs font-semibold text-[#0f172a] transition hover:bg-[#eff6ff] hover:text-[#2563eb]"
                >
                  {detailUser.isActive ? 'Deactivate Account' : 'Activate Account'}
                </button>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Activate / Deactivate Confirmation */}
      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={statusTarget?.isActive ? 'Deactivate user account?' : 'Activate user account?'}
        message={
          statusTarget?.isActive
            ? `${statusTarget.name} will no longer be able to log in or access protected APIs.`
            : `${statusTarget?.name} will regain access to their DevDesk Pro account.`
        }
        confirmLabel={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        loading={saving}
        onConfirm={handleConfirmToggleActive}
        onCancel={() => setStatusTarget(null)}
      />

      {/* Create User Modal */}
      <Modal open={createOpen} title="Create User" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div>
            <label htmlFor="create-user-name" className="mb-1 block text-xs font-medium text-[#0f172a]">
              Full name
            </label>
            <input
              id="create-user-name"
              type="text"
              placeholder="e.g., Jordan Lee"
              value={newUser.name}
              onChange={(e) => setNewUser((p) => ({ ...p, name: e.target.value }))}
              className="dd-input h-10 w-full px-3 text-sm"
              required
            />
          </div>
          <div>
            <label htmlFor="create-user-email" className="mb-1 block text-xs font-medium text-[#0f172a]">
              Email address
            </label>
            <input
              id="create-user-email"
              type="email"
              placeholder="jordan@company.com"
              value={newUser.email}
              onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))}
              className="dd-input h-10 w-full px-3 text-sm"
              required
            />
          </div>
          <div>
            <label htmlFor="create-user-password" className="mb-1 block text-xs font-medium text-[#0f172a]">
              Temporary password
            </label>
            <input
              id="create-user-password"
              type="password"
              placeholder="Min 8 chars, letter + number"
              value={newUser.password}
              onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))}
              className="dd-input h-10 w-full px-3 text-sm"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="create-user-role" className="mb-1 block text-xs font-medium text-[#0f172a]">
                Role
              </label>
              <select
                id="create-user-role"
                value={newUser.role}
                onChange={(e) => setNewUser((p) => ({ ...p, role: e.target.value }))}
                className="dd-input h-10 w-full px-3 text-sm"
              >
                <option value="employee">Employee</option>
                <option value="engineer">Engineer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label htmlFor="create-user-department" className="mb-1 block text-xs font-medium text-[#0f172a]">
                Department
              </label>
              <input
                id="create-user-department"
                type="text"
                placeholder="IT Support"
                value={newUser.department}
                onChange={(e) => setNewUser((p) => ({ ...p, department: e.target.value }))}
                className="dd-input h-10 w-full px-3 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="create-user-job-title" className="mb-1 block text-xs font-medium text-[#0f172a]">
              Job title (optional)
            </label>
            <input
              id="create-user-job-title"
              type="text"
              placeholder="e.g., Support Engineer"
              value={newUser.jobTitle}
              onChange={(e) => setNewUser((p) => ({ ...p, jobTitle: e.target.value }))}
              className="dd-input h-10 w-full px-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-[10px] border border-[#e2e8f0] bg-white px-4 py-2 text-xs font-semibold text-[#0f172a] hover:bg-[#eff6ff]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-[10px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
            >
              {saving ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal open={Boolean(editTarget)} title="Edit User" onClose={() => setEditTarget(null)}>
        <form onSubmit={handleEditSave} className="space-y-3.5">
          <div>
            <label htmlFor="edit-user-name" className="mb-1 block text-xs font-medium text-[#0f172a]">
              Full name
            </label>
            <input
              id="edit-user-name"
              type="text"
              value={editForm.name}
              onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
              className="dd-input h-10 w-full px-3 text-sm"
              required
            />
          </div>
          <div>
            <label htmlFor="edit-user-department" className="mb-1 block text-xs font-medium text-[#0f172a]">
              Department
            </label>
            <input
              id="edit-user-department"
              type="text"
              value={editForm.department}
              onChange={(e) => setEditForm((p) => ({ ...p, department: e.target.value }))}
              className="dd-input h-10 w-full px-3 text-sm"
              required
            />
          </div>
          <div>
            <label htmlFor="edit-user-job-title" className="mb-1 block text-xs font-medium text-[#0f172a]">
              Job title
            </label>
            <input
              id="edit-user-job-title"
              type="text"
              value={editForm.jobTitle}
              onChange={(e) => setEditForm((p) => ({ ...p, jobTitle: e.target.value }))}
              className="dd-input h-10 w-full px-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="rounded-[10px] border border-[#e2e8f0] bg-white px-4 py-2 text-xs font-semibold text-[#0f172a] hover:bg-[#eff6ff]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-[10px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
