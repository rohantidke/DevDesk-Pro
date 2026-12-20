import mongoose from 'mongoose';
import { ActivityLog } from '../models/activityLog.model.js';
import { Comment } from '../models/comment.model.js';
import { Counter } from '../models/counter.model.js';
import { Incident } from '../models/incident.model.js';
import { SLA } from '../models/sla.model.js';
import { User } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import {
  ACTIVITY_ACTIONS,
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  ROLES,
} from '../utils/constants.js';
import { buildSlaSummary, calculateDueDates } from '../utils/sla.js';
import { canTransitionStatus } from '../utils/workflow.js';
import { createNotification, notifyIncidentStakeholders } from './notification.service.js';

const MS_PER_HOUR = 60 * 60 * 1000;
const USER_PUBLIC_FIELDS = 'name email role department jobTitle isActive';

const PRIORITY_RANK_EXPR = {
  $switch: {
    branches: [
      { case: { $eq: ['$priority', INCIDENT_PRIORITIES.LOW] }, then: 1 },
      { case: { $eq: ['$priority', INCIDENT_PRIORITIES.MEDIUM] }, then: 2 },
      { case: { $eq: ['$priority', INCIDENT_PRIORITIES.HIGH] }, then: 3 },
      { case: { $eq: ['$priority', INCIDENT_PRIORITIES.CRITICAL] }, then: 4 },
    ],
    default: 0,
  },
};

export const extractId = (ref) => {
  if (!ref) {
    return null;
  }
  if (typeof ref === 'object' && ref._id) {
    return String(ref._id);
  }
  return String(ref);
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toPlainIncident = (incident) => {
  const plain = typeof incident?.toJSON === 'function' ? incident.toJSON() : { ...incident };
  plain.sla = buildSlaSummary(plain);
  return plain;
};

/**
 * Resolve SLA response/resolution due dates using database SLA policy if present,
 * otherwise falling back to default priority targets in utils/sla.js.
 */
const resolveDueDates = async (priority, baseDate = new Date()) => {
  const slaPolicy = await SLA.findOne({ priority }).lean();

  if (slaPolicy) {
    const baseMs = new Date(baseDate).getTime();
    return {
      responseDueAt: new Date(baseMs + slaPolicy.responseTime * MS_PER_HOUR),
      dueDate: new Date(baseMs + slaPolicy.resolutionTime * MS_PER_HOUR),
    };
  }

  return calculateDueDates(priority, baseDate);
};

/**
 * Generate a unique sequential incident ID like INC-2026-0001.
 */
const generateIncidentId = async () => {
  const year = new Date().getUTCFullYear();
  const sequence = await Counter.getNextSequence(`incident-${year}`);
  return `INC-${year}-${String(sequence).padStart(4, '0')}`;
};

/**
 * Record an entry in the incident activity log.
 */
export const recordActivity = async ({
  incidentId,
  userId,
  action,
  description,
  previousValue = null,
  newValue = null,
}) => {
  await ActivityLog.create({
    incident: incidentId,
    user: userId,
    action,
    description,
    previousValue,
    newValue,
  });
};

/**
 * Verify that the authenticated user is allowed to view the given incident.
 */
export const assertReadAccess = (incident, user) => {
  if (user.role === ROLES.ADMIN) {
    return;
  }

  const userId = String(user._id);

  if (user.role === ROLES.ENGINEER && extractId(incident.assignedEngineer) === userId) {
    return;
  }

  if (user.role === ROLES.EMPLOYEE && extractId(incident.reporter) === userId) {
    return;
  }

  throw ApiError.forbidden('You do not have permission to access this incident.');
};

const populateIncident = (query) =>
  query
    .populate('reporter', USER_PUBLIC_FIELDS)
    .populate('assignedEngineer', USER_PUBLIC_FIELDS);

/**
 * Create a new incident with server-generated ID, reporter, open status, and SLA due dates.
 */
export const createIncident = async (payload, currentUser) => {
  const incidentId = await generateIncidentId();
  const now = new Date();
  const { responseDueAt, dueDate } = await resolveDueDates(payload.priority, now);

  const incident = await Incident.create({
    incidentId,
    title: payload.title,
    description: payload.description,
    category: payload.category,
    priority: payload.priority,
    status: INCIDENT_STATUSES.OPEN,
    reporter: currentUser._id,
    assignedEngineer: null,
    department: payload.department || currentUser.department || 'General',
    responseDueAt,
    dueDate,
    resolution: '',
  });

  await recordActivity({
    incidentId: incident._id,
    userId: currentUser._id,
    action: ACTIVITY_ACTIONS.INCIDENT_CREATED,
    description: `Incident ${incident.incidentId} created with ${incident.priority} priority.`,
    newValue: {
      incidentId: incident.incidentId,
      priority: incident.priority,
      status: incident.status,
    },
  });

  return toPlainIncident(incident);
};

/**
 * List incidents with role-scoped visibility, search, filters, sorting, and pagination.
 */
export const listIncidents = async (queryParams, currentUser) => {
  const {
    search,
    status,
    priority,
    category,
    department,
    assignedEngineer,
    reporter,
    from,
    to,
    sortBy,
    sortOrder,
    page,
    limit,
  } = queryParams;

  const filter = {};

  // Enforce role-based visibility strictly on the backend
  if (currentUser.role === ROLES.EMPLOYEE) {
    filter.reporter = currentUser._id;
  } else if (currentUser.role === ROLES.ENGINEER) {
    filter.assignedEngineer = currentUser._id;
  } else {
    if (assignedEngineer) {
      filter.assignedEngineer = assignedEngineer;
    }
    if (reporter) {
      filter.reporter = reporter;
    }
  }

  if (status) {
    filter.status = status;
  }
  if (priority) {
    filter.priority = priority;
  }
  if (category) {
    filter.category = category;
  }
  if (department) {
    filter.department = new RegExp(`^${escapeRegex(department)}$`, 'i');
  }
  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ incidentId: safeRegex }, { title: safeRegex }];
  }
  if (from || to) {
    filter.createdAt = {};
    if (from) {
      filter.createdAt.$gte = new Date(`${from}T00:00:00.000Z`);
    }
    if (to) {
      filter.createdAt.$lte = new Date(`${to}T23:59:59.999Z`);
    }
  }

  const sortDirection = sortOrder === 'asc' ? 1 : -1;
  const skip = (page - 1) * limit;

  let items = [];
  let total = 0;

  if (sortBy === 'priority') {
    // Aggregation $match does not auto-cast string IDs to ObjectId
    const matchFilter = { ...filter };
    if (matchFilter.reporter && !(matchFilter.reporter instanceof mongoose.Types.ObjectId)) {
      matchFilter.reporter = new mongoose.Types.ObjectId(String(matchFilter.reporter));
    }
    if (
      matchFilter.assignedEngineer &&
      !(matchFilter.assignedEngineer instanceof mongoose.Types.ObjectId)
    ) {
      matchFilter.assignedEngineer = new mongoose.Types.ObjectId(
        String(matchFilter.assignedEngineer),
      );
    }

    const [result] = await Incident.aggregate([
      { $match: matchFilter },
      { $addFields: { priorityRank: PRIORITY_RANK_EXPR } },
      { $sort: { priorityRank: sortDirection, createdAt: -1 } },
      {
        $facet: {
          items: [{ $skip: skip }, { $limit: limit }, { $project: { priorityRank: 0, __v: 0 } }],
          count: [{ $count: 'total' }],
        },
      },
    ]);

    items = result?.items || [];
    total = result?.count?.[0]?.total || 0;
    if (items.length > 0) {
      items = await Incident.populate(items, [
        { path: 'reporter', select: USER_PUBLIC_FIELDS },
        { path: 'assignedEngineer', select: USER_PUBLIC_FIELDS },
      ]);
    }
  } else {
    const [docs, count] = await Promise.all([
      populateIncident(
        Incident.find(filter)
          .sort({ createdAt: sortDirection })
          .skip(skip)
          .limit(limit),
      ),
      Incident.countDocuments(filter),
    ]);

    items = docs;
    total = count;
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    incidents: items.map(toPlainIncident),
    pagination: {
      total,
      page,
      totalPages,
      limit,
    },
  };
};

/**
 * Retrieve a single incident by ID with authorization check.
 */
export const getIncidentById = async (id, currentUser) => {
  const incident = await populateIncident(Incident.findById(id));

  if (!incident) {
    throw ApiError.notFound('Incident not found.');
  }

  assertReadAccess(incident, currentUser);

  return toPlainIncident(incident);
};

/**
 * Update permitted incident fields based on caller role.
 */
export const updateIncident = async (id, payload, currentUser) => {
  const incident = await Incident.findById(id);

  if (!incident) {
    throw ApiError.notFound('Incident not found.');
  }

  const userId = String(currentUser._id);
  let allowedFields = [];

  if (currentUser.role === ROLES.ADMIN) {
    allowedFields = ['title', 'description', 'category', 'department', 'resolution'];
  } else if (currentUser.role === ROLES.ENGINEER) {
    if (extractId(incident.assignedEngineer) !== userId) {
      throw ApiError.forbidden('You can only update incidents assigned to you.');
    }
    allowedFields = ['resolution'];
  } else if (currentUser.role === ROLES.EMPLOYEE) {
    if (extractId(incident.reporter) !== userId) {
      throw ApiError.forbidden('You can only update your own incidents.');
    }
    if (incident.status !== INCIDENT_STATUSES.OPEN) {
      throw ApiError.forbidden('Employees can only edit incidents while status is open.');
    }
    allowedFields = ['title', 'description', 'category', 'department'];
  }

  const previousSnapshot = {};
  const nextSnapshot = {};

  for (const field of allowedFields) {
    if (payload[field] !== undefined && payload[field] !== incident[field]) {
      previousSnapshot[field] = incident[field];
      nextSnapshot[field] = payload[field];
      incident[field] = payload[field];
    }
  }

  if (Object.keys(nextSnapshot).length === 0) {
    return toPlainIncident(incident);
  }

  await incident.save();

  await recordActivity({
    incidentId: incident._id,
    userId: currentUser._id,
    action: ACTIVITY_ACTIONS.INCIDENT_UPDATED,
    description: `Updated fields: ${Object.keys(nextSnapshot).join(', ')}.`,
    previousValue: previousSnapshot,
    newValue: nextSnapshot,
  });

  return toPlainIncident(incident);
};

/**
 * Assign an incident to an active engineer (Admin only).
 */
export const assignIncident = async (id, engineerId, currentUser) => {
  const [incident, engineer] = await Promise.all([
    Incident.findById(id),
    User.findById(engineerId),
  ]);

  if (!incident) {
    throw ApiError.notFound('Incident not found.');
  }

  if (!engineer) {
    throw ApiError.notFound('Engineer user not found.');
  }

  if (engineer.role !== ROLES.ENGINEER) {
    throw ApiError.badRequest('Assigned user must have the engineer role.');
  }

  if (!engineer.isActive) {
    throw ApiError.badRequest('Cannot assign an incident to an inactive engineer.');
  }

  const previousEngineerId = extractId(incident.assignedEngineer);
  const previousStatus = incident.status;

  incident.assignedEngineer = engineer._id;

  if (incident.status === INCIDENT_STATUSES.OPEN) {
    incident.status = INCIDENT_STATUSES.ASSIGNED;
  }

  await incident.save();

  await recordActivity({
    incidentId: incident._id,
    userId: currentUser._id,
    action: ACTIVITY_ACTIONS.INCIDENT_ASSIGNED,
    description: `Incident assigned to ${engineer.name}.`,
    previousValue: { assignedEngineer: previousEngineerId, status: previousStatus },
    newValue: { assignedEngineer: String(engineer._id), status: incident.status },
  });

  if (String(engineer._id) !== String(currentUser._id)) {
    await createNotification({
      recipient: engineer._id,
      incident: incident._id,
      type: 'incident_assigned',
      title: `Assigned: ${incident.incidentId}`,
      message: `${currentUser.name} assigned "${incident.title}" to you.`,
    });
  }

  return toPlainIncident(incident);
};

/**
 * Update incident priority and recalculate SLA deadlines from creation time.
 */
export const updateIncidentPriority = async (id, priority, currentUser) => {
  const incident = await Incident.findById(id);

  if (!incident) {
    throw ApiError.notFound('Incident not found.');
  }

  if (
    currentUser.role === ROLES.ENGINEER &&
    extractId(incident.assignedEngineer) !== String(currentUser._id)
  ) {
    throw ApiError.forbidden('You can only change priority for incidents assigned to you.');
  }

  const previousPriority = incident.priority;
  if (previousPriority === priority) {
    return toPlainIncident(incident);
  }

  const previousDueDate = incident.dueDate;
  const { responseDueAt, dueDate } = await resolveDueDates(
    priority,
    incident.createdAt || new Date(),
  );

  incident.priority = priority;
  incident.responseDueAt = responseDueAt;
  incident.dueDate = dueDate;

  await incident.save();

  await recordActivity({
    incidentId: incident._id,
    userId: currentUser._id,
    action: ACTIVITY_ACTIONS.PRIORITY_CHANGED,
    description: `Priority changed from ${previousPriority} to ${priority}.`,
    previousValue: { priority: previousPriority, dueDate: previousDueDate },
    newValue: { priority, dueDate },
  });

  await notifyIncidentStakeholders({
    incident,
    actorId: currentUser._id,
    type: 'priority_changed',
    title: `Priority updated: ${incident.incidentId}`,
    message: `Priority changed from ${previousPriority} to ${priority}.`,
  });

  return toPlainIncident(incident);
};

/**
 * Transition incident status with workflow validation, RBAC checks, and resolution timestamps.
 */
export const updateIncidentStatus = async (id, { status: nextStatus, resolution }, currentUser) => {
  const incident = await Incident.findById(id);

  if (!incident) {
    throw ApiError.notFound('Incident not found.');
  }

  const userId = String(currentUser._id);

  if (currentUser.role === ROLES.ENGINEER) {
    if (extractId(incident.assignedEngineer) !== userId) {
      throw ApiError.forbidden('You can only update status for incidents assigned to you.');
    }
  } else if (currentUser.role === ROLES.EMPLOYEE) {
    if (extractId(incident.reporter) !== userId) {
      throw ApiError.forbidden('You can only update status for your own incidents.');
    }
    const employeeAllowed =
      (incident.status === INCIDENT_STATUSES.RESOLVED &&
        [INCIDENT_STATUSES.CLOSED, INCIDENT_STATUSES.OPEN].includes(nextStatus)) ||
      (incident.status === INCIDENT_STATUSES.CLOSED && nextStatus === INCIDENT_STATUSES.OPEN);

    if (!employeeAllowed) {
      throw ApiError.forbidden('Employees may only confirm closure or reopen resolved/closed incidents.');
    }
  }

  const previousStatus = incident.status;

  if (previousStatus === nextStatus) {
    throw ApiError.badRequest(`Incident is already in "${nextStatus}" status.`);
  }

  if (!canTransitionStatus(previousStatus, nextStatus)) {
    throw ApiError.badRequest(
      `Invalid status transition from "${previousStatus}" to "${nextStatus}".`,
    );
  }

  const now = new Date();
  incident.status = nextStatus;

  if (
    !incident.firstResponseAt &&
    currentUser.role !== ROLES.EMPLOYEE &&
    [INCIDENT_STATUSES.IN_PROGRESS, INCIDENT_STATUSES.PENDING, INCIDENT_STATUSES.RESOLVED].includes(
      nextStatus,
    )
  ) {
    incident.firstResponseAt = now;
  }

  if (resolution !== undefined) {
    incident.resolution = resolution;
  }

  let action = ACTIVITY_ACTIONS.STATUS_CHANGED;

  if (nextStatus === INCIDENT_STATUSES.RESOLVED) {
    incident.resolvedAt = now;
    action = ACTIVITY_ACTIONS.INCIDENT_RESOLVED;
  } else if (nextStatus === INCIDENT_STATUSES.CLOSED) {
    incident.closedAt = now;
    action = ACTIVITY_ACTIONS.INCIDENT_CLOSED;
  } else if (nextStatus === INCIDENT_STATUSES.OPEN || nextStatus === INCIDENT_STATUSES.IN_PROGRESS) {
    incident.closedAt = null;
    if (previousStatus === INCIDENT_STATUSES.RESOLVED || previousStatus === INCIDENT_STATUSES.CLOSED) {
      incident.resolvedAt = null;
    }
  }

  await incident.save();

  await recordActivity({
    incidentId: incident._id,
    userId: currentUser._id,
    action,
    description: `Status changed from ${previousStatus} to ${nextStatus}.`,
    previousValue: { status: previousStatus },
    newValue: {
      status: nextStatus,
      ...(resolution !== undefined ? { resolution } : {}),
    },
  });

  await notifyIncidentStakeholders({
    incident,
    actorId: currentUser._id,
    type: 'status_changed',
    title: `Status updated: ${incident.incidentId}`,
    message: `Status changed from ${previousStatus} to ${nextStatus}.`,
  });

  return toPlainIncident(incident);
};

/**
 * Delete an incident and its associated comments and activity logs (Admin only).
 */
export const deleteIncident = async (id) => {
  const incident = await Incident.findByIdAndDelete(id);

  if (!incident) {
    throw ApiError.notFound('Incident not found.');
  }

  await Promise.all([
    Comment.deleteMany({ incident: incident._id }),
    ActivityLog.deleteMany({ incident: incident._id }),
  ]);

  return { deletedId: String(incident._id), incidentId: incident.incidentId };
};
