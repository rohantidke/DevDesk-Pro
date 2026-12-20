import { Router } from 'express';
import {
  assign,
  changePriority,
  changeStatus,
  create,
  getById,
  list,
  remove,
  update,
} from '../controllers/incident.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { incidentCommentsRouter } from './comment.routes.js';
import { ROLES } from '../utils/constants.js';
import {
  assignIncidentSchema,
  createIncidentSchema,
  incidentIdParamSchema,
  listIncidentsQuerySchema,
  updateIncidentSchema,
  updatePrioritySchema,
  updateStatusSchema,
} from '../validators/incident.validator.js';

const router = Router();

// All incident endpoints require authentication
router.use(authenticate);

router.post('/', validate(createIncidentSchema), create);
router.get('/', validate(listIncidentsQuerySchema, 'query'), list);
router.get('/:id', validate(incidentIdParamSchema, 'params'), getById);
router.patch(
  '/:id',
  validate(incidentIdParamSchema, 'params'),
  validate(updateIncidentSchema),
  update,
);
router.delete(
  '/:id',
  authorize(ROLES.ADMIN),
  validate(incidentIdParamSchema, 'params'),
  remove,
);

router.patch(
  '/:id/assign',
  authorize(ROLES.ADMIN),
  validate(incidentIdParamSchema, 'params'),
  validate(assignIncidentSchema),
  assign,
);
router.patch(
  '/:id/priority',
  authorize(ROLES.ADMIN, ROLES.ENGINEER),
  validate(incidentIdParamSchema, 'params'),
  validate(updatePrioritySchema),
  changePriority,
);
router.patch(
  '/:id/status',
  validate(incidentIdParamSchema, 'params'),
  validate(updateStatusSchema),
  changeStatus,
);

// Nested comment and activity log routes: /api/v1/incidents/:id/(comments|activity)
router.use('/:id', incidentCommentsRouter);

export default router;
