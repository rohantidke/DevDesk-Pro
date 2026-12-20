import { Router } from 'express';
import {
  list,
  markAllRead,
  markRead,
  unreadCount,
} from '../controllers/notification.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  listNotificationsQuerySchema,
  notificationIdParamSchema,
} from '../validators/notification.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', validate(listNotificationsQuerySchema, 'query'), list);
router.get('/unread-count', unreadCount);
// Must be registered before /:id/read
router.patch('/read-all', markAllRead);
router.patch('/:id/read', validate(notificationIdParamSchema, 'params'), markRead);

export default router;
