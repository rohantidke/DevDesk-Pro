import { SLA } from '../models/sla.model.js';
import { INCIDENT_PRIORITY_VALUES, SLA_TARGETS_HOURS } from '../utils/constants.js';

/**
 * Return SLA policies for all priorities, falling back to default targets
 * for any priority not yet customized in MongoDB.
 */
export const listSlaPolicies = async () => {
  const savedPolicies = await SLA.find({}).lean();
  const savedMap = new Map(savedPolicies.map((policy) => [policy.priority, policy]));

  return INCIDENT_PRIORITY_VALUES.map((priority) => {
    const saved = savedMap.get(priority);
    if (saved) {
      return {
        _id: saved._id,
        priority: saved.priority,
        responseTime: saved.responseTime,
        resolutionTime: saved.resolutionTime,
        isCustom: true,
        updatedAt: saved.updatedAt,
      };
    }

    const defaults = SLA_TARGETS_HOURS[priority];
    return {
      priority,
      responseTime: defaults.responseHours,
      resolutionTime: defaults.resolutionHours,
      isCustom: false,
      updatedAt: null,
    };
  });
};

/**
 * Create or update an SLA policy for a specific priority (Admin only).
 */
export const upsertSlaPolicy = async (priority, { responseTime, resolutionTime }) => {
  const policy = await SLA.findOneAndUpdate(
    { priority },
    { priority, responseTime, resolutionTime },
    { new: true, upsert: true, runValidators: true },
  );

  return typeof policy.toJSON === 'function' ? policy.toJSON() : policy;
};
