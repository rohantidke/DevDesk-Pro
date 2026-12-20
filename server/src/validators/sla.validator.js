import { z } from 'zod';
import { INCIDENT_PRIORITY_VALUES } from '../utils/constants.js';

export const slaPriorityParamSchema = z.object({
  priority: z.preprocess(
    (value) => (typeof value === 'string' ? value.trim().toLowerCase() : value),
    z.enum(INCIDENT_PRIORITY_VALUES, {
      errorMap: () => ({
        message: `Priority must be one of: ${INCIDENT_PRIORITY_VALUES.join(', ')}.`,
      }),
    }),
  ),
});

export const upsertSlaSchema = z
  .object({
    responseTime: z.coerce
      .number({ required_error: 'Response time is required.' })
      .min(0.1, 'Response time must be greater than 0 hours.')
      .max(720, 'Response time must not exceed 720 hours.'),
    resolutionTime: z.coerce
      .number({ required_error: 'Resolution time is required.' })
      .min(0.1, 'Resolution time must be greater than 0 hours.')
      .max(2160, 'Resolution time must not exceed 2160 hours.'),
  })
  .refine((data) => data.resolutionTime >= data.responseTime, {
    message: 'Resolution time must be greater than or equal to response time.',
    path: ['resolutionTime'],
  });
