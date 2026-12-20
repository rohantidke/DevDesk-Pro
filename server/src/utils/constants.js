export const ROLES = Object.freeze({
  ADMIN: 'admin',
  ENGINEER: 'engineer',
  EMPLOYEE: 'employee',
});

export const ROLE_VALUES = Object.freeze(Object.values(ROLES));

export const INCIDENT_STATUSES = Object.freeze({
  OPEN: 'open',
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in_progress',
  PENDING: 'pending',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
});

export const INCIDENT_STATUS_VALUES = Object.freeze(Object.values(INCIDENT_STATUSES));

export const ACTIVE_INCIDENT_STATUSES = Object.freeze([
  INCIDENT_STATUSES.OPEN,
  INCIDENT_STATUSES.ASSIGNED,
  INCIDENT_STATUSES.IN_PROGRESS,
  INCIDENT_STATUSES.PENDING,
]);

export const INCIDENT_PRIORITIES = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
});

export const INCIDENT_PRIORITY_VALUES = Object.freeze(Object.values(INCIDENT_PRIORITIES));

export const INCIDENT_CATEGORIES = Object.freeze([
  'Hardware',
  'Software',
  'Network',
  'Access & Identity',
  'Security',
  'Email & Collaboration',
  'Cloud & Infrastructure',
  'Other',
]);

export const SLA_TARGETS_HOURS = Object.freeze({
  [INCIDENT_PRIORITIES.CRITICAL]: Object.freeze({ responseHours: 1, resolutionHours: 4 }),
  [INCIDENT_PRIORITIES.HIGH]: Object.freeze({ responseHours: 2, resolutionHours: 8 }),
  [INCIDENT_PRIORITIES.MEDIUM]: Object.freeze({ responseHours: 4, resolutionHours: 24 }),
  [INCIDENT_PRIORITIES.LOW]: Object.freeze({ responseHours: 8, resolutionHours: 72 }),
});

export const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
  [INCIDENT_STATUSES.OPEN]: Object.freeze([
    INCIDENT_STATUSES.ASSIGNED,
    INCIDENT_STATUSES.IN_PROGRESS,
    INCIDENT_STATUSES.PENDING,
    INCIDENT_STATUSES.CLOSED,
  ]),
  [INCIDENT_STATUSES.ASSIGNED]: Object.freeze([
    INCIDENT_STATUSES.IN_PROGRESS,
    INCIDENT_STATUSES.PENDING,
    INCIDENT_STATUSES.RESOLVED,
    INCIDENT_STATUSES.OPEN,
    INCIDENT_STATUSES.CLOSED,
  ]),
  [INCIDENT_STATUSES.IN_PROGRESS]: Object.freeze([
    INCIDENT_STATUSES.PENDING,
    INCIDENT_STATUSES.RESOLVED,
    INCIDENT_STATUSES.ASSIGNED,
  ]),
  [INCIDENT_STATUSES.PENDING]: Object.freeze([
    INCIDENT_STATUSES.IN_PROGRESS,
    INCIDENT_STATUSES.ASSIGNED,
    INCIDENT_STATUSES.RESOLVED,
    INCIDENT_STATUSES.CLOSED,
  ]),
  [INCIDENT_STATUSES.RESOLVED]: Object.freeze([
    INCIDENT_STATUSES.CLOSED,
    INCIDENT_STATUSES.IN_PROGRESS,
    INCIDENT_STATUSES.OPEN,
  ]),
  [INCIDENT_STATUSES.CLOSED]: Object.freeze([INCIDENT_STATUSES.OPEN]),
});

export const ACTIVITY_ACTIONS = Object.freeze({
  INCIDENT_CREATED: 'incident_created',
  INCIDENT_UPDATED: 'incident_updated',
  INCIDENT_ASSIGNED: 'incident_assigned',
  INCIDENT_UNASSIGNED: 'incident_unassigned',
  PRIORITY_CHANGED: 'priority_changed',
  STATUS_CHANGED: 'status_changed',
  COMMENT_ADDED: 'comment_added',
  COMMENT_UPDATED: 'comment_updated',
  COMMENT_DELETED: 'comment_deleted',
  INCIDENT_RESOLVED: 'incident_resolved',
  INCIDENT_CLOSED: 'incident_closed',
  SLA_UPDATED: 'sla_updated',
});

export const ACTIVITY_ACTION_VALUES = Object.freeze(Object.values(ACTIVITY_ACTIONS));
