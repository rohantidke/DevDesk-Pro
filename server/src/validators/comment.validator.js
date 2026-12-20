import { z } from 'zod';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export const commentIdParamSchema = z.object({
  commentId: z.string().trim().regex(OBJECT_ID_REGEX, 'Invalid comment ID format.'),
});

export const createCommentSchema = z.object({
  content: z
    .string({ required_error: 'Comment content is required.' })
    .trim()
    .min(1, 'Comment cannot be empty.')
    .max(3000, 'Comment must not exceed 3000 characters.'),
  isInternal: z.boolean().optional().default(false),
});

export const updateCommentSchema = z.object({
  content: z
    .string({ required_error: 'Comment content is required.' })
    .trim()
    .min(1, 'Comment cannot be empty.')
    .max(3000, 'Comment must not exceed 3000 characters.'),
});

export const activityQuerySchema = z.object({
  order: z.enum(['asc', 'desc']).optional().default('desc'),
});
