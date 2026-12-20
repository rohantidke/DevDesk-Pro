import {
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  SLA_TARGETS_HOURS,
} from './constants.js';

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;

/**
 * Retrieve response and resolution SLA targets (in hours) for a priority level.
 */
export const getSlaTargets = (priority) => {
  return (
    SLA_TARGETS_HOURS[priority] || SLA_TARGETS_HOURS[INCIDENT_PRIORITIES.MEDIUM]
  );
};

/**
 * Calculate initial response and resolution due dates from a base timestamp.
 */
export const calculateDueDates = (priority, baseDate = new Date()) => {
  const baseMs = new Date(baseDate).getTime();
  const { responseHours, resolutionHours } = getSlaTargets(priority);

  return {
    responseDueAt: new Date(baseMs + responseHours * MS_PER_HOUR),
    dueDate: new Date(baseMs + resolutionHours * MS_PER_HOUR),
  };
};

/**
 * Calculate elapsed duration in whole non-negative minutes between two dates.
 */
export const calculateDurationMinutes = (startDate, endDate) => {
  if (!startDate || !endDate) {
    return null;
  }

  const diffMs = new Date(endDate).getTime() - new Date(startDate).getTime();
  if (Number.isNaN(diffMs)) {
    return null;
  }

  return Math.max(0, Math.round(diffMs / MS_PER_MINUTE));
};

/**
 * Determine whether an active incident has passed its resolution due date.
 */
export const isIncidentOverdue = (incident, now = new Date()) => {
  if (!incident || !incident.dueDate) {
    return false;
  }

  if (
    incident.status === INCIDENT_STATUSES.RESOLVED ||
    incident.status === INCIDENT_STATUSES.CLOSED
  ) {
    return false;
  }

  return new Date(now).getTime() > new Date(incident.dueDate).getTime();
};

/**
 * Compute SLA status: 'met' | 'breached' | 'at_risk' | 'on_track'.
 */
export const getSlaStatus = (incident, now = new Date()) => {
  if (!incident || !incident.dueDate) {
    return 'on_track';
  }

  const dueMs = new Date(incident.dueDate).getTime();
  const nowMs = new Date(now).getTime();

  const isCompleted =
    incident.status === INCIDENT_STATUSES.RESOLVED ||
    incident.status === INCIDENT_STATUSES.CLOSED;

  if (isCompleted) {
    const completedAt = incident.resolvedAt || incident.closedAt || incident.updatedAt;
    if (!completedAt) {
      return 'met';
    }
    return new Date(completedAt).getTime() <= dueMs ? 'met' : 'breached';
  }

  if (nowMs > dueMs) {
    return 'breached';
  }

  const createdMs = incident.createdAt
    ? new Date(incident.createdAt).getTime()
    : dueMs - getSlaTargets(incident.priority).resolutionHours * MS_PER_HOUR;

  const totalWindowMs = Math.max(1, dueMs - createdMs);
  const remainingMs = dueMs - nowMs;

  if (remainingMs / totalWindowMs <= 0.25) {
    return 'at_risk';
  }

  return 'on_track';
};

/**
 * Build a complete SLA summary object for API responses.
 */
export const buildSlaSummary = (incident, now = new Date()) => {
  const { responseHours, resolutionHours } = getSlaTargets(incident.priority);
  const completionDate =
    incident.resolvedAt || incident.closedAt || null;

  return {
    responseTargetHours: responseHours,
    resolutionTargetHours: resolutionHours,
    responseDueAt: incident.responseDueAt || null,
    dueDate: incident.dueDate || null,
    firstResponseAt: incident.firstResponseAt || null,
    resolvedAt: incident.resolvedAt || null,
    responseTimeMinutes: calculateDurationMinutes(
      incident.createdAt,
      incident.firstResponseAt,
    ),
    resolutionTimeMinutes: calculateDurationMinutes(
      incident.createdAt,
      completionDate,
    ),
    isOverdue: isIncidentOverdue(incident, now),
    status: getSlaStatus(incident, now),
  };
};
