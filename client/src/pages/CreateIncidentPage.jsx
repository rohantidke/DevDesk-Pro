import { ArrowLeft, Loader2 } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { incidentService } from '../services/incidentService.js';
import {
  DEFAULT_SLA_TARGETS_HOURS,
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITIES,
  PRIORITY_LABELS,
  getErrorMessage,
} from '../utils/formatters.js';

export const CreateIncidentPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: INCIDENT_CATEGORIES[0],
    priority: 'medium',
    department: user?.department || 'General',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (form.description.trim().length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const incident = await incidentService.create({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        department: form.department.trim() || 'General',
      });
      toast.success(`Incident ${incident.incidentId} created!`);
      navigate(`/incidents/${incident._id}`);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create incident.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to="/incidents"
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#64748b] transition hover:text-[#2563eb]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to incidents
        </Link>
        <PageHeader
          title="Create New Incident"
          description="Report a technical issue. An incident ID and SLA deadline are generated automatically."
        />
      </div>

      <div className="dd-card p-6">
        {error && (
          <div
            className="mb-4 rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#dc2626]"
            role="alert"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="inc-title" className="mb-1.5 block text-xs font-medium text-[#0f172a]">
              Title
            </label>
            <input
              id="inc-title"
              type="text"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="e.g., Cannot connect to corporate VPN"
              className="dd-input h-10 w-full px-3.5 text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="inc-category"
                className="mb-1.5 block text-xs font-medium text-[#0f172a]"
              >
                Category
              </label>
              <select
                id="inc-category"
                value={form.category}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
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
                htmlFor="inc-priority"
                className="mb-1.5 block text-xs font-medium text-[#0f172a]"
              >
                Priority
              </label>
              <select
                id="inc-priority"
                value={form.priority}
                onChange={(e) => setForm((prev) => ({ ...prev, priority: e.target.value }))}
                className="dd-input h-10 w-full px-3 text-sm"
              >
                {INCIDENT_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {PRIORITY_LABELS[priority]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="inc-department"
                className="mb-1.5 block text-xs font-medium text-[#0f172a]"
              >
                Department
              </label>
              <input
                id="inc-department"
                type="text"
                value={form.department}
                onChange={(e) => setForm((prev) => ({ ...prev, department: e.target.value }))}
                className="dd-input h-10 w-full px-3.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="inc-desc" className="mb-1.5 block text-xs font-medium text-[#0f172a]">
              Description
            </label>
            <textarea
              id="inc-desc"
              rows={5}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Describe what happened, steps to reproduce, and affected systems..."
              className="dd-input w-full px-3.5 py-2.5 text-sm"
              required
            />
          </div>

          <div className="rounded-[10px] border border-blue-200 bg-[#eff6ff] px-3.5 py-2.5 text-xs text-[#1e40af]">
            Default SLA target for{' '}
            <span className="font-semibold capitalize">{form.priority}</span> priority:{' '}
            <span className="font-semibold">
              {DEFAULT_SLA_TARGETS_HOURS[form.priority]?.response}h response
            </span>{' '}
            ·{' '}
            <span className="font-semibold">
              {DEFAULT_SLA_TARGETS_HOURS[form.priority]?.resolution}h resolution
            </span>{' '}
            (custom admin SLA policies override defaults on submit).
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Link
              to="/incidents"
              className="rounded-[10px] border border-[#e2e8f0] bg-white px-4 py-2 text-xs font-semibold text-[#0f172a] transition hover:bg-[#eff6ff] hover:text-[#2563eb]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-[10px] bg-[#2563eb] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#1d4ed8] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Submitting...' : 'Submit Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
