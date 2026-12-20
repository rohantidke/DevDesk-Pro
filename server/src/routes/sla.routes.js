import { Router } from 'express';
import { list, upsert } from '../controllers/sla.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { ROLES } from '../utils/constants.js';
import { slaPriorityParamSchema, upsertSlaSchema } from '../validators/sla.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', list);
router.put(
  '/:priority',
  authorize(ROLES.ADMIN),
  validate(slaPriorityParamSchema, 'params'),
  validate(upsertSlaSchema),
  upsert,
);

export default router;
