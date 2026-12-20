import { describe, expect, it } from 'vitest';
import { ApiError } from '../utils/ApiError.js';
import { INCIDENT_PRIORITIES, INCIDENT_STATUSES } from '../utils/constants.js';
import {
  buildSlaSummary,
  calculateDueDates,
  calculateDurationMinutes,
  getSlaStatus,
  getSlaTargets,
  isIncidentOverdue,
} from '../utils/sla.js';
import { canTransitionStatus, getAllowedNextStatuses } from '../utils/workflow.js';

describe('SLA utilities', () => {
  it('returns correct response and resolution targets by priority', () => {
    expect(getSlaTargets(INCIDENT_PRIORITIES.CRITICAL)).toEqual({
      responseHours: 1,
      resolutionHours: 4,
    });
    expect(getSlaTargets(INCIDENT_PRIORITIES.HIGH)).toEqual({
      responseHours: 2,
      resolutionHours: 8,
    });
    expect(getSlaTargets(INCIDENT_PRIORITIES.MEDIUM)).toEqual({
      responseHours: 4,
      resolutionHours: 24,
    });
    expect(getSlaTargets(INCIDENT_PRIORITIES.LOW)).toEqual({
      responseHours: 8,
      resolutionHours: 72,
    });
  });

  it('calculates responseDueAt and dueDate from baseDate', () => {
    const base = new Date('2026-01-01T10:00:00.000Z');
    const { responseDueAt, dueDate } = calculateDueDates(INCIDENT_PRIORITIES.CRITICAL, base);

    expect(responseDueAt.toISOString()).toBe('2026-01-01T11:00:00.000Z');
    expect(dueDate.toISOString()).toBe('2026-01-01T14:00:00.000Z');
  });

  it('computes elapsed duration minutes safely', () => {
    const start = new Date('2026-01-01T10:00:00.000Z');
    const end = new Date('2026-01-01T10:45:00.000Z');

    expect(calculateDurationMinutes(start, end)).toBe(45);
    expect(calculateDurationMinutes(start, null)).toBeNull();
    expect(calculateDurationMinutes(end, start)).toBe(0);
  });

  it('identifies overdue active incidents and excludes resolved/closed ones', () => {
    const dueDate = new Date('2026-01-01T12:00:00.000Z');
    const afterDue = new Date('2026-01-01T12:05:00.000Z');

    expect(isIncidentOverdue({ status: INCIDENT_STATUSES.OPEN, dueDate }, afterDue)).toBe(true);
    expect(isIncidentOverdue({ status: INCIDENT_STATUSES.RESOLVED, dueDate }, afterDue)).toBe(
      false,
    );
    expect(isIncidentOverdue({ status: INCIDENT_STATUSES.CLOSED, dueDate }, afterDue)).toBe(false);
  });

  it('reports on_track, at_risk, breached, and met SLA statuses accurately', () => {
    const createdAt = new Date('2026-01-01T00:00:00.000Z');
    const dueDate = new Date('2026-01-01T04:00:00.000Z');

    const active = {
      priority: INCIDENT_PRIORITIES.CRITICAL,
      status: INCIDENT_STATUSES.IN_PROGRESS,
      createdAt,
      dueDate,
    };

    expect(getSlaStatus(active, new Date('2026-01-01T01:00:00.000Z'))).toBe('on_track');
    expect(getSlaStatus(active, new Date('2026-01-01T03:15:00.000Z'))).toBe('at_risk');
    expect(getSlaStatus(active, new Date('2026-01-01T04:30:00.000Z'))).toBe('breached');

    expect(
      getSlaStatus({
        ...active,
        status: INCIDENT_STATUSES.RESOLVED,
        resolvedAt: new Date('2026-01-01T03:30:00.000Z'),
      }),
    ).toBe('met');

    expect(
      getSlaStatus({
        ...active,
        status: INCIDENT_STATUSES.RESOLVED,
        resolvedAt: new Date('2026-01-01T05:00:00.000Z'),
      }),
    ).toBe('breached');
  });

  it('builds a complete SLA summary payload', () => {
    const createdAt = new Date('2026-01-01T00:00:00.000Z');
    const summary = buildSlaSummary(
      {
        priority: INCIDENT_PRIORITIES.HIGH,
        status: INCIDENT_STATUSES.IN_PROGRESS,
        createdAt,
        responseDueAt: new Date('2026-01-01T02:00:00.000Z'),
        dueDate: new Date('2026-01-01T08:00:00.000Z'),
        firstResponseAt: new Date('2026-01-01T00:30:00.000Z'),
        resolvedAt: null,
      },
      new Date('2026-01-01T02:00:00.000Z'),
    );

    expect(summary.responseTargetHours).toBe(2);
    expect(summary.resolutionTargetHours).toBe(8);
    expect(summary.responseTimeMinutes).toBe(30);
    expect(summary.resolutionTimeMinutes).toBeNull();
    expect(summary.isOverdue).toBe(false);
    expect(summary.status).toBe('on_track');
  });
});

describe('Incident workflow utilities', () => {
  it('permits valid status transitions and rejects invalid ones', () => {
    expect(canTransitionStatus(INCIDENT_STATUSES.OPEN, INCIDENT_STATUSES.ASSIGNED)).toBe(true);
    expect(canTransitionStatus(INCIDENT_STATUSES.IN_PROGRESS, INCIDENT_STATUSES.RESOLVED)).toBe(
      true,
    );
    expect(canTransitionStatus(INCIDENT_STATUSES.OPEN, INCIDENT_STATUSES.RESOLVED)).toBe(false);
    expect(canTransitionStatus(INCIDENT_STATUSES.CLOSED, INCIDENT_STATUSES.RESOLVED)).toBe(false);
  });

  it('returns allowed next statuses as a copy', () => {
    const next = getAllowedNextStatuses(INCIDENT_STATUSES.CLOSED);
    expect(next).toEqual([INCIDENT_STATUSES.OPEN]);
    next.push('fake');
    expect(getAllowedNextStatuses(INCIDENT_STATUSES.CLOSED)).toEqual([INCIDENT_STATUSES.OPEN]);
  });
});

describe('ApiError', () => {
  it('creates operational errors with proper HTTP status codes', () => {
    const err = ApiError.badRequest('Validation failed', [{ field: 'email' }]);

    expect(err).toBeInstanceOf(Error);
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe('Validation failed');
    expect(err.isOperational).toBe(true);
    expect(err.errors).toEqual([{ field: 'email' }]);
    expect(ApiError.unauthorized().statusCode).toBe(401);
    expect(ApiError.forbidden().statusCode).toBe(403);
    expect(ApiError.notFound().statusCode).toBe(404);
    expect(ApiError.conflict().statusCode).toBe(409);
  });
});
