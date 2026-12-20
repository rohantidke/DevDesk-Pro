export const INCIDENT_CATEGORIES = [
  'Hardware',
  'Software',
  'Network',
  'Access & Identity',
  'Security',
  'Email & Collaboration',
  'Cloud & Infrastructure',
  'Other',
];

export const INCIDENT_PRIORITIES = ['low', 'medium', 'high', 'critical'];

export const INCIDENT_STATUSES = [
  'open',
  'assigned',
  'in_progress',
  'pending',
  'resolved',
  'closed',
];

export const ALLOWED_STATUS_TRANSITIONS = {
  open: ['assigned', 'in_progress', 'pending', 'closed'],
  assigned: ['in_progress', 'pending', 'resolved', 'open', 'closed'],
  in_progress: ['pending', 'resolved', 'assigned'],
  pending: ['in_progress', 'assigned', 'resolved', 'closed'],
  resolved: ['closed', 'in_progress', 'open'],
  closed: ['open'],
};

export const STATUS_LABELS = {
  open: 'Open',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export const SLA_STATUS_LABELS = {
  on_track: 'On Track',
  at_risk: 'At Risk',
  breached: 'Breached',
  met: 'SLA Met',
};

export const ROLE_LABELS = {
  admin: 'Admin',
  engineer: 'Engineer',
  employee: 'Employee',
};

export const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const formatMinutes = (minutes) => {
  if (minutes === null || minutes === undefined) return '—';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hours}h` : `${hours}h ${rem}m`;
};

export const formatRelativeTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'just now';

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;

  return formatDate(value);
};

export const getPasswordStrength = (password = '') => {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
};

export const STRENGTH_LABELS = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
export const STRENGTH_COLORS = [
  'bg-red-400',
  'bg-red-500',
  'bg-amber-500',
  'bg-blue-500',
  'bg-emerald-500',
];

export const DEFAULT_SLA_TARGETS_HOURS = {
  critical: { response: 1, resolution: 4 },
  high: { response: 2, resolution: 8 },
  medium: { response: 4, resolution: 24 },
  low: { response: 8, resolution: 72 },
};

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.errors?.length) {
    return error.response.data.errors.map((item) => item.message).join(' ');
  }
  return error?.response?.data?.message || error?.message || fallback;
};
