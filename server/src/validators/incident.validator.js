import { z } from 'zod';
import {
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITY_VALUES,
  INCIDENT_STATUS_VALUES,
} from '../utils/constants.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const objectIdSchema = (label = 'ID') =>
  z.string().trim().regex(OBJECT_ID_REGEX, `Invalid ${label} format.`);

const normalizeStatusInput = (value) => {
  if (typeof value !== 'string') {
    return value;
  }
  return value.trim().toLowerCase().replace(/\s+/g, '_');
};

const normalizePriorityInput = (value) => {
  if (typeof value !== 'string') {
    return value;
  }
  return value.trim().toLowerCase();
};

const prioritySchema = z.preprocess(
  normalizePriorityInput,
  z.enum(INCIDENT_PRIORITY_VALUES, {
    errorMap: () => ({
      message: `Priority must be one of: ${INCIDENT_PRIORITY_VALUES.join(', ')}.`,
    }),
  }),
);

const statusSchema = z.preprocess(
  normalizeStatusInput,
  z.enum(INCIDENT_STATUS_VALUES, {
    errorMap: () => ({
      message: `Status must be one of: ${INCIDENT_STATUS_VALUES.join(', ')}.`,
    }),
  }),
);

export const incidentIdParamSchema = z.object({
  id: objectIdSchema('incident ID'),
});

/**
 * Create incident schema.
 * Reporter, incidentId, status, and dueDate are always set server-side.
 */
export const createIncidentSchema = z.object({
  title: z
    .string({ required_error: 'Title is required.' })
    .trim()
    .min(3, 'Title must be at least 3 characters.')
    .max(160, 'Title must not exceed 160 characters.'),
  description: z
    .string({ required_error: 'Description is required.' })
    .trim()
    .min(10, 'Description must be at least 10 characters.')
    .max(5000, 'Description must not exceed 5000 characters.'),
  category: z.enum(INCIDENT_CATEGORIES, {
    errorMap: () => ({
      message: `Category must be one of: ${INCIDENT_CATEGORIES.join(', ')}.`,
    }),
  }),
  priority: prioritySchema.default('medium'),
  department: z
    .string()
    .trim()
    .min(1, 'Department cannot be empty.')
    .max(80, 'Department must not exceed 80 characters.')
    .optional(),
});

export const updateIncidentSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Title must be at least 3 characters.')
      .max(160, 'Title must not exceed 160 characters.')
      .optional(),
    description: z
      .string()
      .trim()
      .min(10, 'Description must be at least 10 characters.')
      .max(5000, 'Description must not exceed 5000 characters.')
      .optional(),
    category: z
      .enum(INCIDENT_CATEGORIES, {
        errorMap: () => ({
          message: `Category must be one of: ${INCIDENT_CATEGORIES.join(', ')}.`,
        }),
      })
      .optional(),
    department: z
      .string()
      .trim()
      .min(1, 'Department cannot be empty.')
      .max(80, 'Department must not exceed 80 characters.')
      .optional(),
    resolution: z
      .string()
      .trim()
      .max(5000, 'Resolution must not exceed 5000 characters.')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one updatable field must be provided.',
  });

export const assignIncidentSchema = z.object({
  engineerId: objectIdSchema('engineer ID'),
});

export const updatePrioritySchema = z.object({
  priority: prioritySchema,
});

export const updateStatusSchema = z.object({
  status: statusSchema,
  resolution: z
    .string()
    .trim()
    .max(5000, 'Resolution must not exceed 5000 characters.')
    .optional(),
});

export const listIncidentsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: statusSchema.optional(),
  priority: prioritySchema.optional(),
  category: z.enum(INCIDENT_CATEGORIES).optional(),
  department: z.string().trim().max(80).optional(),
  assignedEngineer: objectIdSchema('assigned engineer ID').optional(),
  reporter: objectIdSchema('reporter ID').optional(),
  from: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'From date must use YYYY-MM-DD format.')
    .optional(),
  to: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'To date must use YYYY-MM-DD format.')
    .optional(),
  sortBy: z.enum(['createdAt', 'priority']).optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
});
