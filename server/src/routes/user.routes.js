import { Router } from 'express';
import {
  create,
  list,
  listEngineers,
  update,
  updatePassword,
  updateProfile,
} from '../controllers/user.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { ROLES } from '../utils/constants.js';
import {
  changePasswordSchema,
  createUserSchema,
  listUsersQuerySchema,
  updateMyProfileSchema,
  updateUserSchema,
  userIdParamSchema,
} from '../validators/user.validator.js';

const router = Router();
router.use(authenticate);

// Self-service profile endpoints (must be registered before /:id)
router.patch('/me', validate(updateMyProfileSchema), updateProfile);
router.patch('/me/password', validate(changePasswordSchema), updatePassword);

// Admin-only user management endpoints
router.get('/engineers', authorize(ROLES.ADMIN), listEngineers);
router.get('/', authorize(ROLES.ADMIN), validate(listUsersQuerySchema, 'query'), list);
router.post('/', authorize(ROLES.ADMIN), validate(createUserSchema), create);
router.patch(
  '/:id',
  authorize(ROLES.ADMIN),
  validate(userIdParamSchema, 'params'),
  validate(updateUserSchema),
  update,
);

export default router;
