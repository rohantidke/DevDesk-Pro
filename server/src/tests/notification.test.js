import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../app.js';
import { Notification } from '../models/notification.model.js';
import { User } from '../models/user.model.js';
import { notifyIncidentStakeholders } from '../services/notification.service.js';
import { ROLES } from '../utils/constants.js';

const TEST_SECRET = 'test-only-jwt-secret-key-for-notifications-123';

const IDS = {
  engineer: '507f1f77bcf86cd799439002',
  employee: '507f1f77bcf86cd799439005',
  incident: '607f1f77bcf86cd799439011',
  notif1: '907f1f77bcf86cd799439041',
};

const makeUser = (overrides = {}) => {
  const user = {
    _id: IDS.employee,
    name: 'Test User',
    email: 'user@devdesk.test',
    role: ROLES.EMPLOYEE,
    isActive: true,
    ...overrides,
  };
  return {
    ...user,
    toJSON: () => ({ ...user }),
  };
};

const usersById = {
  [IDS.engineer]: makeUser({ _id: IDS.engineer, name: 'Engineer', role: ROLES.ENGINEER }),
  [IDS.employee]: makeUser({ _id: IDS.employee, name: 'Employee', role: ROLES.EMPLOYEE }),
};

const tokenFor = (userId) => {
  const user = usersById[userId];
  return jwt.sign({ sub: user._id, role: user.role }, TEST_SECRET, { expiresIn: '1h' });
};

const mockFindChain = (docs) => {
  const query = {
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    populate: vi.fn().mockImplementation(() => query),
    then: (resolve, reject) => Promise.resolve(docs).then(resolve, reject),
  };
  return query;
};

describe('Notifications API', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = TEST_SECRET;
    process.env.JWT_EXPIRES_IN = '1h';
    vi.spyOn(User, 'findById').mockImplementation(async (id) => usersById[String(id)] || null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requires authentication on notifications endpoints', async () => {
    const res = await request(app).get('/api/v1/notifications');
    expect(res.status).toBe(401);
  });

  it('lists notifications with unreadCount and pagination', async () => {
    vi.spyOn(Notification, 'find').mockReturnValue(
      mockFindChain([
        {
          _id: IDS.notif1,
          recipient: IDS.employee,
          type: 'status_changed',
          title: 'Status updated',
          message: 'Incident moved to in_progress.',
          isRead: false,
        },
      ]),
    );
    vi.spyOn(Notification, 'countDocuments').mockResolvedValueOnce(1).mockResolvedValueOnce(1);

    const res = await request(app)
      .get('/api/v1/notifications?unreadOnly=true')
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`);

    expect(res.status).toBe(200);
    expect(res.body.data.notifications).toHaveLength(1);
    expect(res.body.data.unreadCount).toBe(1);
    expect(res.body.meta.pagination.total).toBe(1);
  });

  it('returns unread notification count', async () => {
    vi.spyOn(Notification, 'countDocuments').mockResolvedValue(3);

    const res = await request(app)
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`);

    expect(res.status).toBe(200);
    expect(res.body.data.unreadCount).toBe(3);
  });

  it('marks a notification as read and returns 404 for non-owned notification', async () => {
    vi.spyOn(Notification, 'findOneAndUpdate')
      .mockResolvedValueOnce({ _id: IDS.notif1, isRead: true })
      .mockResolvedValueOnce(null);

    const okRes = await request(app)
      .patch(`/api/v1/notifications/${IDS.notif1}/read`)
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.notification.isRead).toBe(true);

    const notFoundRes = await request(app)
      .patch(`/api/v1/notifications/${IDS.notif1}/read`)
      .set('Authorization', `Bearer ${tokenFor(IDS.engineer)}`);
    expect(notFoundRes.status).toBe(404);
  });

  it('marks all unread notifications as read', async () => {
    vi.spyOn(Notification, 'updateMany').mockResolvedValue({ modifiedCount: 4 });

    const res = await request(app)
      .patch('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`);

    expect(res.status).toBe(200);
    expect(res.body.data.modifiedCount).toBe(4);
  });

  it('excludes actor and skips reporter when includeReporter is false', async () => {
    const createSpy = vi.spyOn(Notification, 'create').mockResolvedValue({});

    await notifyIncidentStakeholders({
      incident: {
        _id: IDS.incident,
        reporter: IDS.employee,
        assignedEngineer: IDS.engineer,
      },
      actorId: IDS.engineer,
      type: 'comment_added',
      title: 'Internal note',
      message: 'Engineer internal note',
      includeReporter: false,
      includeEngineer: true,
    });

    expect(createSpy).not.toHaveBeenCalled();

    await notifyIncidentStakeholders({
      incident: {
        _id: IDS.incident,
        reporter: IDS.employee,
        assignedEngineer: IDS.engineer,
      },
      actorId: IDS.engineer,
      type: 'status_changed',
      title: 'Status changed',
      message: 'Moved to in_progress',
    });

    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({ recipient: IDS.employee }),
    );
  });

  it('skips creating notifications when recipient disabled that notification preference', async () => {
    const createSpy = vi.spyOn(Notification, 'create').mockResolvedValue({});
    vi.spyOn(User, 'findById').mockImplementation(async (id) => {
      if (String(id) === IDS.employee) {
        return {
          ...usersById[IDS.employee],
          preferences: { notifications: { statusChanged: false, commentAdded: true } },
        };
      }
      return usersById[String(id)] || null;
    });

    await notifyIncidentStakeholders({
      incident: {
        _id: IDS.incident,
        reporter: IDS.employee,
        assignedEngineer: IDS.engineer,
      },
      actorId: IDS.engineer,
      type: 'status_changed',
      title: 'Status changed',
      message: 'Should be skipped by preference.',
    });
    expect(createSpy).not.toHaveBeenCalled();

    await notifyIncidentStakeholders({
      incident: {
        _id: IDS.incident,
        reporter: IDS.employee,
        assignedEngineer: IDS.engineer,
      },
      actorId: IDS.engineer,
      type: 'comment_added',
      title: 'New comment',
      message: 'Should be delivered.',
    });
    expect(createSpy).toHaveBeenCalledTimes(1);
  });
});
