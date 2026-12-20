import { ActivityLog } from '../models/activityLog.model.js';
import { Comment } from '../models/comment.model.js';
import { Incident } from '../models/incident.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ACTIVITY_ACTIONS, ROLES } from '../utils/constants.js';
import { assertReadAccess, extractId, recordActivity } from './incident.service.js';
import { notifyIncidentStakeholders } from './notification.service.js';

const USER_PUBLIC_FIELDS = 'name email role department jobTitle';

const ensureIncidentAccess = async (incidentId, currentUser) => {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw ApiError.notFound('Incident not found.');
  }

  assertReadAccess(incident, currentUser);
  return incident;
};

/**
 * Add a comment to an incident.
 * Employees are prevented from posting internal notes.
 */
export const addComment = async (incidentId, { content, isInternal = false }, currentUser) => {
  const incident = await ensureIncidentAccess(incidentId, currentUser);

  if (isInternal && currentUser.role === ROLES.EMPLOYEE) {
    throw ApiError.forbidden('Employees cannot post internal notes.');
  }

  const comment = await Comment.create({
    incident: incident._id,
    author: currentUser._id,
    content,
    isInternal: Boolean(isInternal),
  });

  // Track first response time when an engineer or admin posts the first reply
  if (!incident.firstResponseAt && currentUser.role !== ROLES.EMPLOYEE) {
    incident.firstResponseAt = new Date();
    await incident.save();
  }

  await recordActivity({
    incidentId: incident._id,
    userId: currentUser._id,
    action: ACTIVITY_ACTIONS.COMMENT_ADDED,
    description: isInternal ? 'Added an internal note.' : 'Added a comment.',
    newValue: {
      commentId: String(comment._id),
      isInternal: Boolean(isInternal),
    },
  });

  await notifyIncidentStakeholders({
    incident,
    actorId: currentUser._id,
    type: 'comment_added',
    title: `New comment on ${incident.incidentId}`,
    message: isInternal
      ? `${currentUser.name} added an internal note.`
      : `${currentUser.name} posted a new comment.`,
    includeReporter: !isInternal,
    includeEngineer: true,
  });

  return typeof comment.toJSON === 'function' ? comment.toJSON() : comment;
};

/**
 * List comments chronologically for an incident.
 * Internal notes are excluded for employees.
 */
export const listComments = async (incidentId, currentUser) => {
  const incident = await ensureIncidentAccess(incidentId, currentUser);

  const filter = { incident: incident._id };
  if (currentUser.role === ROLES.EMPLOYEE) {
    filter.isInternal = false;
  }

  const comments = await Comment.find(filter)
    .sort({ createdAt: 1 })
    .populate('author', USER_PUBLIC_FIELDS);

  return comments.map((item) => (typeof item.toJSON === 'function' ? item.toJSON() : item));
};

/**
 * Edit an existing comment. Allowed for the comment author or an admin.
 */
export const updateComment = async (commentId, { content }, currentUser) => {
  const comment = await Comment.findById(commentId);
  if (!comment) {
    throw ApiError.notFound('Comment not found.');
  }

  const isAuthor = extractId(comment.author) === String(currentUser._id);
  if (!isAuthor && currentUser.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('You do not have permission to edit this comment.');
  }

  const previousContent = comment.content;
  comment.content = content;
  comment.editedAt = new Date();
  await comment.save();

  await recordActivity({
    incidentId: comment.incident,
    userId: currentUser._id,
    action: ACTIVITY_ACTIONS.COMMENT_UPDATED,
    description: 'Updated a comment.',
    previousValue: { commentId: String(comment._id), content: previousContent },
    newValue: { commentId: String(comment._id), content },
  });

  return typeof comment.toJSON === 'function' ? comment.toJSON() : comment;
};

/**
 * Delete a comment. Allowed for the comment author or an admin.
 */
export const deleteComment = async (commentId, currentUser) => {
  const comment = await Comment.findById(commentId);
  if (!comment) {
    throw ApiError.notFound('Comment not found.');
  }

  const isAuthor = extractId(comment.author) === String(currentUser._id);
  if (!isAuthor && currentUser.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('You do not have permission to delete this comment.');
  }

  await Comment.findByIdAndDelete(comment._id);

  await recordActivity({
    incidentId: comment.incident,
    userId: currentUser._id,
    action: ACTIVITY_ACTIONS.COMMENT_DELETED,
    description: 'Deleted a comment.',
    previousValue: { commentId: String(comment._id) },
    newValue: null,
  });

  return { deletedId: String(comment._id) };
};

/**
 * Retrieve the activity log timeline for an incident.
 */
export const listIncidentActivity = async (incidentId, { order = 'desc' }, currentUser) => {
  const incident = await ensureIncidentAccess(incidentId, currentUser);

  const sortDirection = order === 'asc' ? 1 : -1;
  const logs = await ActivityLog.find({ incident: incident._id })
    .sort({ createdAt: sortDirection })
    .populate('user', USER_PUBLIC_FIELDS);

  return logs.map((entry) => (typeof entry.toJSON === 'function' ? entry.toJSON() : entry));
};
