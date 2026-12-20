import { z } from 'zod';
import { ROLE_VALUES } from '../utils/constants.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export const userIdParamSchema = z.object({
  id: z.string().trim().regex(OBJECT_ID_REGEX, 'Invalid user ID format.'),
});

const strongPasswordSchema = z
  .string({ required_error: 'Password is required.' })
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password must not exceed 128 characters.')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
  .regex(/\d/, 'Password must contain at least one number.');

export const listUsersQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  role: z.enum(ROLE_VALUES).optional(),
  department: z.string().trim().max(80).optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
});

export const createUserSchema = z.object({
  name: z
    .string({ required_error: 'Name is required.' })
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(100, 'Name must not exceed 100 characters.'),
  email: z
    .string({ required_error: 'Email is required.' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address.')
    .max(254, 'Email must not exceed 254 characters.'),
  password: strongPasswordSchema,
  role: z.enum(ROLE_VALUES, {
    errorMap: () => ({ message: `Role must be one of: ${ROLE_VALUES.join(', ')}.` }),
  }),
  department: z.string().trim().min(1).max(80).optional().default('General'),
  jobTitle: z.string().trim().max(100).optional().default(''),
});

export const updateUserSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    role: z.enum(ROLE_VALUES).optional(),
    department: z.string().trim().min(1).max(80).optional(),
    jobTitle: z.string().trim().max(100).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one updatable field must be provided.',
  });

const notificationPreferencesSchema = z
  .object({
    incidentAssigned: z.boolean().optional(),
    statusChanged: z.boolean().optional(),
    priorityChanged: z.boolean().optional(),
    commentAdded: z.boolean().optional(),
    slaAlerts: z.boolean().optional(),
  })
  .strict();

const userPreferencesSchema = z
  .object({
    theme: z.enum(['light', 'dark', 'system']).optional(),
    notifications: notificationPreferencesSchema.optional(),
  })
  .strict();

export const updateMyProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    department: z.string().trim().min(1).max(80).optional(),
    jobTitle: z.string().trim().max(100).optional(),
    preferences: userPreferencesSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one profile field must be provided.',
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ required_error: 'Current password is required.' })
      .min(1, 'Current password is required.')
      .max(128),
    newPassword: strongPasswordSchema,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from the current password.',
    path: ['newPassword'],
  });
