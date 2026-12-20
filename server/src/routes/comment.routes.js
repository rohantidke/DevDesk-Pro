import { Router } from 'express';
import {
  create,
  list,
  listActivity,
  remove,
  update,
} from '../controllers/comment.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  activityQuerySchema,
  commentIdParamSchema,
  createCommentSchema,
  updateCommentSchema,
} from '../validators/comment.validator.js';
import { incidentIdParamSchema } from '../validators/incident.validator.js';

/**
 * Nested under /api/v1/incidents/:id
 */
export const incidentCommentsRouter = Router({ mergeParams: true });

incidentCommentsRouter.post(
  '/comments',
  validate(incidentIdParamSchema, 'params'),
  validate(createCommentSchema),
  create,
);
incidentCommentsRouter.get(
  '/comments',
  validate(incidentIdParamSchema, 'params'),
  list,
);
incidentCommentsRouter.get(
  '/activity',
  validate(incidentIdParamSchema, 'params'),
  validate(activityQuerySchema, 'query'),
  listActivity,
);

/**
 * Mounted at /api/v1/comments
 */
const commentsRouter = Router();
commentsRouter.use(authenticate);

commentsRouter.patch(
  '/:commentId',
  validate(commentIdParamSchema, 'params'),
  validate(updateCommentSchema),
  update,
);
commentsRouter.delete(
  '/:commentId',
  validate(commentIdParamSchema, 'params'),
  remove,
);

export default commentsRouter;
