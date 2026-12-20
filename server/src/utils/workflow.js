import { ALLOWED_STATUS_TRANSITIONS } from './constants.js';

/**
 * Return the list of valid next statuses from a given current status.
 */
export const getAllowedNextStatuses = (currentStatus) => {
  const allowed = ALLOWED_STATUS_TRANSITIONS[currentStatus];
  return allowed ? [...allowed] : [];
};

/**
 * Validate whether transitioning an incident from currentStatus to nextStatus is permitted.
 */
export const canTransitionStatus = (currentStatus, nextStatus) => {
  const allowed = ALLOWED_STATUS_TRANSITIONS[currentStatus];
  if (!allowed) {
    return false;
  }

  return allowed.includes(nextStatus);
};
