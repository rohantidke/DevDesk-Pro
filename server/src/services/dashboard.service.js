import mongoose from 'mongoose';
import { ActivityLog } from '../models/activityLog.model.js';
import { Incident } from '../models/incident.model.js';
import { User } from '../models/user.model.js';
import {
  ACTIVE_INCIDENT_STATUSES,
  INCIDENT_PRIORITIES,
  INCIDENT_PRIORITY_VALUES,
  INCIDENT_STATUSES,
  INCIDENT_STATUS_VALUES,
  ROLES,
} from '../utils/constants.js';
import { buildSlaSummary } from '../utils/sla.js';

const USER_PUBLIC_FIELDS = 'name email role department jobTitle';
const ALLOWED_DAYS = new Set([7, 30, 90]);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toObjectId = (id) =>
  id instanceof mongoose.Types.ObjectId ? id : new mongoose.Types.ObjectId(String(id));

const formatIncidentSummary = (incident) => {
  const plain = typeof incident?.toJSON === 'function' ? incident.toJSON() : { ...incident };
  plain.sla = buildSlaSummary(plain);
  return plain;
};

const toBreakdownArray = (rows, keyName) =>
  rows.map((row) => ({ [keyName]: row._id, count: row.count }));

const parseDaysFilter = (rawDays) => {
  const num = Number(rawDays);
  if (ALLOWED_DAYS.has(num)) {
    return num;
  }
  return null;
};

const getAdminDashboard = async ({ days, department, priority, status }) => {
  const now = new Date();
  const baseFilter = {};

  if (days) {
    baseFilter.createdAt = { $gte: new Date(now.getTime() - days * 24 * 60 * 60 * 1000) };
  }
  if (department) {
    baseFilter.department = new RegExp(`^${escapeRegex(department)}$`, 'i');
  }
  if (priority && INCIDENT_PRIORITY_VALUES.includes(priority)) {
    baseFilter.priority = priority;
  }
  if (status && INCIDENT_STATUS_VALUES.includes(status)) {
    baseFilter.status = status;
  }

  const trendStart = new Date(now.getTime() - (days || 30) * 24 * 60 * 60 * 1000);
  const trendFilter = {
    ...baseFilter,
    createdAt: { $gte: trendStart },
  };

  const [
    totalIncidents,
    openIncidents,
    inProgressIncidents,
    resolvedIncidents,
    overdueIncidents,
    criticalIncidents,
    totalEmployees,
    totalEngineers,
    statusAgg,
    priorityAgg,
    categoryAgg,
    departmentAgg,
    trendsAgg,
    slaMetricsAgg,
    workloadAgg,
    recentIncidents,
    recentActivity,
    availableDepartments,
  ] = await Promise.all([
    Incident.countDocuments(baseFilter),
    Incident.countDocuments({ ...baseFilter, status: { $in: ACTIVE_INCIDENT_STATUSES } }),
    Incident.countDocuments({ ...baseFilter, status: INCIDENT_STATUSES.IN_PROGRESS }),
    Incident.countDocuments({
      ...baseFilter,
      status: { $in: [INCIDENT_STATUSES.RESOLVED, INCIDENT_STATUSES.CLOSED] },
    }),
    Incident.countDocuments({
      ...baseFilter,
      status: { $in: ACTIVE_INCIDENT_STATUSES },
      dueDate: { $lt: now },
    }),
    Incident.countDocuments({
      ...baseFilter,
      priority: INCIDENT_PRIORITIES.CRITICAL,
      status: { $in: ACTIVE_INCIDENT_STATUSES },
    }),
    User.countDocuments({ role: ROLES.EMPLOYEE }),
    User.countDocuments({ role: ROLES.ENGINEER }),
    Incident.aggregate([
      { $match: baseFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Incident.aggregate([
      { $match: baseFilter },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Incident.aggregate([
      { $match: baseFilter },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
    Incident.aggregate([
      { $match: baseFilter },
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    Incident.aggregate([
      { $match: trendFilter },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Incident.aggregate([
      {
        $match: {
          ...baseFilter,
          status: { $in: [INCIDENT_STATUSES.RESOLVED, INCIDENT_STATUSES.CLOSED] },
        },
      },
      {
        $project: {
          completedAt: { $ifNull: ['$resolvedAt', { $ifNull: ['$closedAt', '$updatedAt'] }] },
          dueDate: 1,
          createdAt: 1,
        },
      },
      {
        $group: {
          _id: null,
          totalCompleted: { $sum: 1 },
          metSla: {
            $sum: { $cond: [{ $lte: ['$completedAt', '$dueDate'] }, 1, 0] },
          },
          avgResolutionMs: {
            $avg: { $subtract: ['$completedAt', '$createdAt'] },
          },
        },
      },
    ]),
    Incident.aggregate([
      {
        $match: {
          ...baseFilter,
          assignedEngineer: { $ne: null },
          status: { $in: ACTIVE_INCIDENT_STATUSES },
        },
      },
      { $group: { _id: '$assignedEngineer', activeCount: { $sum: 1 } } },
      { $sort: { activeCount: -1 } },
      { $limit: 8 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'engineer',
        },
      },
      { $unwind: '$engineer' },
      {
        $project: {
          _id: 0,
          engineerId: '$_id',
          name: '$engineer.name',
          activeCount: 1,
        },
      },
    ]),
    Incident.find(baseFilter)
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('reporter', USER_PUBLIC_FIELDS)
      .populate('assignedEngineer', USER_PUBLIC_FIELDS),
    ActivityLog.find({})
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('user', USER_PUBLIC_FIELDS)
      .populate('incident', 'incidentId title'),
    Incident.distinct('department'),
  ]);

  const slaRow = slaMetricsAgg?.[0];
  const slaCompliancePercent =
    slaRow && slaRow.totalCompleted > 0
      ? Math.round((slaRow.metSla / slaRow.totalCompleted) * 100)
      : null;
  const avgResolutionHours =
    slaRow && typeof slaRow.avgResolutionMs === 'number'
      ? Math.max(0, Math.round((slaRow.avgResolutionMs / (1000 * 60 * 60)) * 10) / 10)
      : null;

  return {
    role: ROLES.ADMIN,
    days,
    filters: {
      days,
      department: department || null,
      priority: priority || null,
      status: status || null,
    },
    availableDepartments: (availableDepartments || []).filter(Boolean).sort(),
    summary: {
      totalIncidents,
      openIncidents,
      inProgressIncidents,
      resolvedIncidents,
      overdueIncidents,
      criticalIncidents,
      totalEmployees,
      totalEngineers,
      slaCompliancePercent,
      avgResolutionHours,
    },
    statusBreakdown: toBreakdownArray(statusAgg, 'status'),
    priorityBreakdown: toBreakdownArray(priorityAgg, 'priority'),
    categoryBreakdown: toBreakdownArray(categoryAgg, 'category'),
    departmentBreakdown: toBreakdownArray(departmentAgg || [], 'department'),
    incidentTrends: (trendsAgg || []).map((row) => ({ date: row._id, count: row.count })),
    engineerWorkload: workloadAgg || [],
    recentIncidents: recentIncidents.map(formatIncidentSummary),
    recentActivity,
  };
};

const getEngineerDashboard = async (userId, days) => {
  const now = new Date();
  const engineerObjId = toObjectId(userId);
  const assignedFilter = {
    assignedEngineer: engineerObjId,
    ...(days ? { createdAt: { $gte: new Date(now.getTime() - days * 24 * 60 * 60 * 1000) } } : {}),
  };

  const [
    assignedIncidents,
    inProgressIncidents,
    pendingIncidents,
    highPriorityIncidents,
    resolvedIncidents,
    overdueIncidents,
    priorityAgg,
    recentAssignments,
  ] = await Promise.all([
    Incident.countDocuments(assignedFilter),
    Incident.countDocuments({ ...assignedFilter, status: INCIDENT_STATUSES.IN_PROGRESS }),
    Incident.countDocuments({ ...assignedFilter, status: INCIDENT_STATUSES.PENDING }),
    Incident.countDocuments({
      ...assignedFilter,
      priority: { $in: [INCIDENT_PRIORITIES.HIGH, INCIDENT_PRIORITIES.CRITICAL] },
      status: { $in: ACTIVE_INCIDENT_STATUSES },
    }),
    Incident.countDocuments({
      ...assignedFilter,
      status: { $in: [INCIDENT_STATUSES.RESOLVED, INCIDENT_STATUSES.CLOSED] },
    }),
    Incident.countDocuments({
      ...assignedFilter,
      status: { $in: ACTIVE_INCIDENT_STATUSES },
      dueDate: { $lt: now },
    }),
    Incident.aggregate([
      { $match: assignedFilter },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Incident.find(assignedFilter)
      .sort({ dueDate: 1, updatedAt: -1 })
      .limit(8)
      .populate('reporter', USER_PUBLIC_FIELDS)
      .populate('assignedEngineer', USER_PUBLIC_FIELDS),
  ]);

  return {
    role: ROLES.ENGINEER,
    days,
    summary: {
      assignedIncidents,
      inProgressIncidents,
      pendingIncidents,
      highPriorityIncidents,
      resolvedIncidents,
      overdueIncidents,
    },
    priorityBreakdown: toBreakdownArray(priorityAgg, 'priority'),
    recentAssignments: recentAssignments.map(formatIncidentSummary),
  };
};

const getEmployeeDashboard = async (userId, days) => {
  const now = new Date();
  const reporterObjId = toObjectId(userId);
  const ownFilter = {
    reporter: reporterObjId,
    ...(days ? { createdAt: { $gte: new Date(now.getTime() - days * 24 * 60 * 60 * 1000) } } : {}),
  };

  const [myIncidents, openRequests, resolvedRequests, recentIncidents, myIncidentIds] =
    await Promise.all([
      Incident.countDocuments(ownFilter),
      Incident.countDocuments({
        ...ownFilter,
        status: { $in: ACTIVE_INCIDENT_STATUSES },
      }),
      Incident.countDocuments({
        ...ownFilter,
        status: { $in: [INCIDENT_STATUSES.RESOLVED, INCIDENT_STATUSES.CLOSED] },
      }),
      Incident.find(ownFilter)
        .sort({ createdAt: -1 })
        .limit(6)
        .populate('reporter', USER_PUBLIC_FIELDS)
        .populate('assignedEngineer', USER_PUBLIC_FIELDS),
      Incident.find(ownFilter).select('_id').lean(),
    ]);

  const ids = myIncidentIds.map((doc) => doc._id);
  const recentActivity =
    ids.length > 0
      ? await ActivityLog.find({ incident: { $in: ids } })
          .sort({ createdAt: -1 })
          .limit(8)
          .populate('user', USER_PUBLIC_FIELDS)
          .populate('incident', 'incidentId title')
      : [];

  return {
    role: ROLES.EMPLOYEE,
    days,
    summary: {
      myIncidents,
      openRequests,
      resolvedRequests,
    },
    recentIncidents: recentIncidents.map(formatIncidentSummary),
    recentActivity,
  };
};

/**
 * Return dashboard statistics and recent data scoped strictly to the caller's role.
 */
export const getDashboardData = async (currentUser, rawFilters = null) => {
  const filters =
    rawFilters && typeof rawFilters === 'object' ? rawFilters : { days: rawFilters };
  const days = parseDaysFilter(filters.days);
  const department =
    typeof filters.department === 'string' ? filters.department.trim() : '';
  const priority =
    typeof filters.priority === 'string' ? filters.priority.trim().toLowerCase() : '';
  const status =
    typeof filters.status === 'string' ? filters.status.trim().toLowerCase() : '';

  if (currentUser.role === ROLES.ADMIN) {
    return getAdminDashboard({ days, department, priority, status });
  }

  if (currentUser.role === ROLES.ENGINEER) {
    return getEngineerDashboard(currentUser._id, days);
  }

  return getEmployeeDashboard(currentUser._id, days);
};
