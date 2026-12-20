import { Incident } from '../models/incident.model.js';
import { User } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ACTIVE_INCIDENT_STATUSES, ROLES } from '../utils/constants.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toSafeUser = (user) => (typeof user?.toJSON === 'function' ? user.toJSON() : user);

/**
 * List users with search, role/active filters, and pagination (Admin only).
 */
export const listUsers = async ({ search, role, department, isActive, page, limit }) => {
  const filter = {};

  if (role) {
    filter.role = role;
  }
  if (department) {
    filter.department = new RegExp(`^${escapeRegex(department)}$`, 'i');
  }
  if (typeof isActive === 'boolean') {
    filter.isActive = isActive;
  }
  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: safeRegex }, { email: safeRegex }];
  }

  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return {
    users: users.map(toSafeUser),
    pagination: {
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      limit,
    },
  };
};

/**
 * List active engineers with their current active incident workload count.
 */
export const listEngineersWithWorkload = async () => {
  const [engineers, workloads] = await Promise.all([
    User.find({ role: ROLES.ENGINEER, isActive: true }).sort({ name: 1 }),
    Incident.aggregate([
      {
        $match: {
          assignedEngineer: { $ne: null },
          status: { $in: ACTIVE_INCIDENT_STATUSES },
        },
      },
      {
        $group: {
          _id: '$assignedEngineer',
          activeCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const workloadMap = new Map(workloads.map((row) => [String(row._id), row.activeCount]));

  return engineers.map((engineer) => ({
    ...toSafeUser(engineer),
    activeIncidentCount: workloadMap.get(String(engineer._id)) || 0,
  }));
};

/**
 * Create a user with an explicit role (Admin only).
 */
export const createUser = async ({ name, email, password, role, department, jobTitle }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw ApiError.conflict('An account with this email already exists.');
  }

  let user;
  try {
    user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
      department: department?.trim() || 'General',
      jobTitle: jobTitle?.trim() || '',
      isActive: true,
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw ApiError.conflict('An account with this email already exists.');
    }
    throw error;
  }

  return toSafeUser(user);
};

/**
 * Update a user's details, role, or activation status (Admin only).
 * Prevents admins from deactivating or demoting their own account.
 */
export const updateUser = async (targetUserId, payload, currentUser) => {
  const user = await User.findById(targetUserId);
  if (!user) {
    throw ApiError.notFound('User not found.');
  }

  const isSelf = String(user._id) === String(currentUser._id);

  if (isSelf && payload.isActive === false) {
    throw ApiError.badRequest('You cannot deactivate your own account.');
  }

  if (isSelf && payload.role && payload.role !== ROLES.ADMIN) {
    throw ApiError.badRequest('You cannot remove your own admin role.');
  }

  for (const field of ['name', 'role', 'department', 'jobTitle', 'isActive']) {
    if (payload[field] !== undefined) {
      user[field] = payload[field];
    }
  }

  await user.save();
  return toSafeUser(user);
};

const DEFAULT_NOTIFICATION_PREFS = Object.freeze({
  incidentAssigned: true,
  statusChanged: true,
  priorityChanged: true,
  commentAdded: true,
  slaAlerts: true,
});

/**
 * Update the authenticated user's own non-privileged profile fields and preferences.
 */
export const updateMyProfile = async (userId, payload) => {
  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.notFound('User not found.');
  }

  for (const field of ['name', 'department', 'jobTitle']) {
    if (payload[field] !== undefined) {
      user[field] = payload[field];
    }
  }

  if (payload.preferences) {
    const existingPrefs = user.preferences || {};
    const existingNotifications = existingPrefs.notifications || {};

    const nextNotifications = {
      ...DEFAULT_NOTIFICATION_PREFS,
      ...(typeof existingNotifications.toObject === 'function'
        ? existingNotifications.toObject()
        : existingNotifications),
      ...(payload.preferences.notifications || {}),
    };

    user.preferences = {
      theme: payload.preferences.theme ?? existingPrefs.theme ?? 'system',
      notifications: nextNotifications,
    };
  }

  await user.save();
  return toSafeUser(user);
};

/**
 * Change the authenticated user's password after verifying their current password.
 */
export const changeMyPassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw ApiError.notFound('User not found.');
  }

  const isValid = await user.comparePassword(currentPassword);
  if (!isValid) {
    throw ApiError.unauthorized('Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();
};
