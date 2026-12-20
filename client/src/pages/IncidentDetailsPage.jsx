import { AlertTriangle, ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PriorityBadge, SlaBadge, StatusBadge } from '../components/common/Badges.jsx';
import { Modal } from '../components/common/Modal.jsx';
import { ConfirmDialog, ErrorState, PageSkeleton } from '../components/common/States.jsx';
import { ActivityTimeline } from '../components/incidents/ActivityTimeline.jsx';
import { CommentThread } from '../components/incidents/CommentThread.jsx';
import { SlaSummaryCard } from '../components/incidents/SlaSummaryCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { incidentService } from '../services/incidentService.js';
import { userService } from '../services/userService.js';
import {
  ALLOWED_STATUS_TRANSITIONS,
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITIES,
  PRIORITY_LABELS,
  STATUS_LABELS,
  formatDateTime,
  getErrorMessage,
} from '../utils/formatters.js';

export const IncidentDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [incident, setIncident] = useState(null);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedEngineer, setSelectedEngineer] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('medium');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [resolutionText, setResolutionText] = useState('');

  const [busy, setBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: INCIDENT_CATEGORIES[0],
    department: '',
  });

  const isAdmin = user?.role === 'admin';
  const isEngineer = user?.role === 'engineer';
  const isEmployee = user?.role === 'employee';

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [incData, commentsData, activityData] = await Promise.all([
        incidentService.getById(id),
        incidentService.listComments(id),
        incidentService.listActivity(id, 'desc'),
      ]);

      setIncident(incData);
      setComments(commentsData);
      setActivity(activityData);
      setSelectedEngineer(incData.assignedEngineer?._id || incData.assignedEngineer || '');
      setSelectedPriority(incData.priority);
      setResolutionText(incData.resolution || '');
      setEditForm({
        title: incData.title || '',
        description: incData.description || '',
        category: incData.category || INCIDENT_CATEGORIES[0],
        department: incData.department || 'General',
      });

      const allowed = ALLOWED_STATUS_TRANSITIONS[incData.status] || [];
      setSelectedStatus(allowed[0] || '');

      if (isAdmin) {
        const engList = await userService.listEngineers();
        setEngineers(engList);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load incident details.'));
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAssign = async () => {
    if (!selectedEngineer) return;
    setBusy(true);
    try {
      await incidentService.assign(id, selectedEngineer);
      toast.success('Engineer assigned successfully.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to assign engineer.'));
    } finally {
      setBusy(false);
    }
  };

  const handlePriorityUpdate = async () => {
    setBusy(true);
    try {
      await incidentService.updatePriority(id, selectedPriority);
      toast.success('Priority updated and SLA recalculated.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update priority.'));
    } finally {
      setBusy(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!selectedStatus) return;
    setBusy(true);
    try {
      await incidentService.updateStatus(id, {
        status: selectedStatus,
        ...(selectedStatus === 'resolved' || resolutionText.trim()
          ? { resolution: resolutionText.trim() }
          : {}),
      });
      toast.success(`Status updated to ${STATUS_LABELS[selectedStatus] || selectedStatus}.`);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status.'));
    } finally {
      setBusy(false);
    }
  };

  const handleAddComment = async (payload) => {
    setBusy(true);
    try {
      await incidentService.addComment(id, payload);
      toast.success('Comment posted.');
      await loadAll();
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to post comment.'));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleEditComment = async (commentId, content) => {
    setBusy(true);
    try {
      await incidentService.updateComment(commentId, content);
      toast.success('Comment updated.');
      await loadAll();
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update comment.'));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    setBusy(true);
    try {
      await incidentService.deleteComment(commentId);
      toast.success('Comment deleted.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete comment.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteIncident = async () => {
    setBusy(true);
    try {
      await incidentService.remove(id);
      toast.success('Incident deleted.');
      navigate('/incidents', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete incident.'));
      setBusy(false);
    }
  };

  const handleEditIncident = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await incidentService.update(id, {
        title: editForm.title.trim(),
        description: editForm.description.trim(),
        category: editForm.category,
        department: editForm.department.trim() || 'General',
      });
      toast.success('Incident updated.');
      setEditOpen(false);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update incident.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <PageSkeleton />;
  if (error || !incident) {
    return <ErrorState message={error || 'Incident not found.'} onRetry={loadAll} />;
  }

  const allNextStatuses = ALLOWED_STATUS_TRANSITIONS[incident.status] || [];
  const nextStatuses = isEmployee
    ? incident.status === 'resolved'
      ? ['closed', 'open']
      : incident.status === 'closed'
        ? ['open']
        : []
    : allNextStatuses;

  const canChangePriority = isAdmin || isEngineer;
  const canEditDetails =
    isAdmin ||
    (isEmployee &&
      incident.status === 'open' &&
      String(incident.reporter?._id || incident.reporter) === String(user?._id));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <Link
            to="/incidents"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748b] transition hover:text-[#2563eb]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to incidents
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-[#2563eb]">
              {incident.incidentId}
            </span>
            <StatusBadge status={incident.status} />
            <PriorityBadge priority={incident.priority} />
            <SlaBadge status={incident.sla?.status || 'on_track'} />
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#0f172a]">
            {incident.title}
          </h1>
          <p className="mt-1 text-xs text-[#64748b]">
            Reported by <span className="font-medium text-[#0f172a]">{incident.reporter?.name || 'Unknown'}</span>{' '}
            · {incident.department} · {incident.category} · Created {formatDateTime(incident.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canEditDetails && (
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-2 rounded-[10px] border border-[#e2e8f0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0f172a] transition hover:bg-[#eff6ff] hover:text-[#2563eb]"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center gap-2 rounded-[10px] border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#dc2626] transition hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}
        </div>
      </div>

      {incident.sla?.isOverdue && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#dc2626]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            This incident has breached its SLA resolution deadline ({formatDateTime(incident.dueDate)}).
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="dd-card p-6">
            <h2 className="text-sm font-semibold text-[#0f172a]">Description</h2>
            <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-[#0f172a]">
              {incident.description}
            </p>
            {incident.resolution && (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <h3 className="text-[11px] font-semibold tracking-wider text-[#16a34a] uppercase">
                  Resolution
                </h3>
                <p className="mt-1 whitespace-pre-wrap text-sm text-emerald-900">
                  {incident.resolution}
                </p>
              </div>
            )}
          </div>

          <CommentThread
            comments={comments}
            currentUser={user}
            isAdmin={isAdmin}
            isEmployee={isEmployee}
            busy={busy}
            onAddComment={handleAddComment}
            onEditComment={handleEditComment}
            onDeleteComment={handleDeleteComment}
          />

          <ActivityTimeline activity={activity} />
        </div>

        <div className="space-y-5">
          {/* Requester Details */}
          <div className="dd-card p-5">
            <h2 className="mb-3 text-sm font-semibold text-[#0f172a]">Requester</h2>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eff6ff] text-xs font-semibold text-[#2563eb]">
                {incident.reporter?.name?.charAt(0)?.toUpperCase() || 'U'}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#0f172a]">
                  {incident.reporter?.name || 'Unknown'}
                </p>
                <p className="truncate text-[11px] text-[#64748b]">
                  {incident.reporter?.email || '—'}
                </p>
                <p className="truncate text-[11px] text-[#64748b]">{incident.department}</p>
              </div>
            </div>
          </div>

          <SlaSummaryCard incident={incident} />

          <div className="dd-card p-5">
            <h2 className="mb-3 text-sm font-semibold text-[#0f172a]">Assignment</h2>
            <p className="mb-3 text-xs text-[#64748b]">
              Current:{' '}
              <span className="font-semibold text-[#0f172a]">
                {incident.assignedEngineer?.name || 'Unassigned'}
              </span>
            </p>
            {isAdmin && (
              <div className="space-y-2.5">
                <select
                  aria-label="Assign engineer"
                  value={selectedEngineer}
                  onChange={(e) => setSelectedEngineer(e.target.value)}
                  className="dd-input h-10 w-full px-3 text-sm"
                >
                  <option value="">Select engineer...</option>
                  {engineers.map((eng) => (
                    <option key={eng._id} value={eng._id}>
                      {eng.name} ({eng.activeIncidentCount} active)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={busy || !selectedEngineer}
                  onClick={handleAssign}
                  className="w-full rounded-[10px] bg-[#2563eb] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"
                >
                  Assign Engineer
                </button>
              </div>
            )}
          </div>

          {canChangePriority && (
            <div className="dd-card p-5">
              <h2 className="mb-3 text-sm font-semibold text-[#0f172a]">Priority</h2>
              <div className="space-y-2.5">
                <select
                  aria-label="Incident priority"
                  value={selectedPriority}
                  onChange={(e) => setSelectedPriority(e.target.value)}
                  className="dd-input h-10 w-full px-3 text-sm"
                >
                  {INCIDENT_PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {PRIORITY_LABELS[priority]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={busy || selectedPriority === incident.priority}
                  onClick={handlePriorityUpdate}
                  className="w-full rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 text-xs font-semibold text-[#0f172a] transition hover:border-blue-200 hover:bg-[#eff6ff] hover:text-[#2563eb] disabled:opacity-50"
                >
                  Update Priority
                </button>
              </div>
            </div>
          )}

          {nextStatuses.length > 0 && (
            <div className="dd-card p-5">
              <h2 className="mb-3 text-sm font-semibold text-[#0f172a]">Workflow Status</h2>
              <div className="space-y-2.5">
                <select
                  aria-label="Workflow status"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="dd-input h-10 w-full px-3 text-sm"
                >
                  {nextStatuses.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status] || status}
                    </option>
                  ))}
                </select>

                {(isAdmin || isEngineer) && selectedStatus === 'resolved' && (
                  <textarea
                    rows={3}
                    value={resolutionText}
                    onChange={(e) => setResolutionText(e.target.value)}
                    placeholder="Resolution summary..."
                    className="dd-input w-full px-3 py-2 text-xs"
                  />
                )}

                <button
                  type="button"
                  disabled={busy || !selectedStatus}
                  onClick={handleStatusUpdate}
                  className="w-full rounded-[10px] bg-[#16a34a] px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  Update Status
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete incident?"
        message={`This will permanently delete ${incident.incidentId} along with all comments and activity logs.`}
        confirmLabel="Delete Incident"
        loading={busy}
        onConfirm={handleDeleteIncident}
        onCancel={() => setDeleteOpen(false)}
      />

      <Modal
        open={editOpen}
        title="Edit Incident"
        maxWidth="max-w-lg"
        onClose={() => setEditOpen(false)}
      >
        <form onSubmit={handleEditIncident} className="space-y-3.5">
          <div>
            <label
              htmlFor="edit-inc-title"
              className="mb-1 block text-xs font-medium text-[#0f172a]"
            >
              Title
            </label>
            <input
              id="edit-inc-title"
              type="text"
              value={editForm.title}
              onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
              className="dd-input h-10 w-full px-3 text-sm"
              required
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-inc-category"
                className="mb-1 block text-xs font-medium text-[#0f172a]"
              >
                Category
              </label>
              <select
                id="edit-inc-category"
                value={editForm.category}
                onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
                className="dd-input h-10 w-full px-3 text-sm"
              >
                {INCIDENT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="edit-inc-department"
                className="mb-1 block text-xs font-medium text-[#0f172a]"
              >
                Department
              </label>
              <input
                id="edit-inc-department"
                type="text"
                value={editForm.department}
                onChange={(e) => setEditForm((p) => ({ ...p, department: e.target.value }))}
                className="dd-input h-10 w-full px-3 text-sm"
                required
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="edit-inc-description"
              className="mb-1 block text-xs font-medium text-[#0f172a]"
            >
              Description
            </label>
            <textarea
              id="edit-inc-description"
              rows={4}
              value={editForm.description}
              onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
              className="dd-input w-full px-3 py-2 text-sm"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="rounded-[10px] border border-[#e2e8f0] bg-white px-4 py-2 text-xs font-semibold text-[#0f172a] hover:bg-[#eff6ff]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-[10px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
