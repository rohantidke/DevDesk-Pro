import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../app.js';
import { ActivityLog } from '../models/activityLog.model.js';
import { Incident } from '../models/incident.model.js';
import { SLA } from '../models/sla.model.js';
import { User } from '../models/user.model.js';
import { ROLES } from '../utils/constants.js';

const TEST_SECRET = 'test-only-jwt-secret-key-for-users-sla-dash-123';

const IDS = {
  admin: '507f1f77bcf86cd799439001',
  engineer: '507f1f77bcf86cd799439002',
  employee: '507f1f77bcf86cd799439005',
};

const makeUser = (overrides = {}) => {
  const data = {
    _id: IDS.employee,
    name: 'Test User',
    email: 'user@devdesk.test',
    role: ROLES.EMPLOYEE,
    department: 'Engineering',
    jobTitle: 'Analyst',
    isActive: true,
    ...overrides,
  };

  return {
    comparePassword: vi.fn().mockResolvedValue(true),
    save: vi.fn().mockImplementation(async function save() {
      return this;
    }),
    ...data,
    toJSON() {
      const { comparePassword: _c, save: _s, password: _p, toJSON: _t, ...safe } = this;
      return safe;
    },
  };
};

const usersById = {
  [IDS.admin]: makeUser({ _id: IDS.admin, name: 'Admin User', email: 'admin@devdesk.test', role: ROLES.ADMIN }),
  [IDS.engineer]: makeUser({ _id: IDS.engineer, name: 'Alice Eng', email: 'alice@devdesk.test', role: ROLES.ENGINEER }),
  [IDS.employee]: makeUser({ _id: IDS.employee, name: 'Carol Emp', email: 'carol@devdesk.test', role: ROLES.EMPLOYEE }),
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
    select: vi.fn().mockReturnThis(),
    lean: vi.fn().mockImplementation(async () => docs),
    populate: vi.fn().mockImplementation(() => query),
    then: (resolve, reject) => Promise.resolve(docs).then(resolve, reject),
  };
  return query;
};

describe('Users, SLA, and Dashboard APIs', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = TEST_SECRET;
    process.env.JWT_EXPIRES_IN = '1h';

    vi.spyOn(User, 'findById').mockImplementation((id) => {
      const user = usersById[String(id)] || null;
      const promise = Promise.resolve(user);
      promise.select = vi.fn().mockResolvedValue(user);
      return promise;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Users & Profile API', () => {
    it('allows authenticated user to update own profile without changing role', async () => {
      const user = makeUser({ _id: IDS.employee });
      usersById[IDS.employee] = user;

      const response = await request(app)
        .patch('/api/v1/users/me')
        .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`)
        .send({ name: 'Carol Updated', department: 'Finance', role: 'admin' });

      expect(response.status).toBe(200);
      expect(response.body.data.user.name).toBe('Carol Updated');
      expect(response.body.data.user.role).toBe(ROLES.EMPLOYEE);
    });

    it('merges and persists user theme and notification preferences via PATCH /api/v1/users/me', async () => {
      const user = makeUser({
        _id: IDS.employee,
        preferences: {
          theme: 'light',
          notifications: {
            incidentAssigned: true,
            statusChanged: true,
            priorityChanged: true,
            commentAdded: true,
            slaAlerts: true,
          },
        },
      });
      usersById[IDS.employee] = user;

      const response = await request(app)
        .patch('/api/v1/users/me')
        .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`)
        .send({
          preferences: {
            theme: 'dark',
            notifications: { statusChanged: false },
          },
        });

      expect(response.status).toBe(200);
      expect(response.body.data.user.preferences.theme).toBe('dark');
      expect(response.body.data.user.preferences.notifications).toEqual({
        incidentAssigned: true,
        statusChanged: false,
        priorityChanged: true,
        commentAdded: true,
        slaAlerts: true,
      });
    });

    it('rejects invalid theme or non-boolean notification preferences', async () => {
      const badTheme = await request(app)
        .patch('/api/v1/users/me')
        .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`)
        .send({ preferences: { theme: 'neon' } });
      expect(badTheme.status).toBe(400);

      const badNotif = await request(app)
        .patch('/api/v1/users/me')
        .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`)
        .send({ preferences: { notifications: { statusChanged: 'no' } } });
      expect(badNotif.status).toBe(400);
    });

    it('rejects password change when current password is incorrect', async () => {
      usersById[IDS.employee] = makeUser({
        _id: IDS.employee,
        comparePassword: vi.fn().mockResolvedValue(false),
      });

      const response = await request(app)
        .patch('/api/v1/users/me/password')
        .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`)
        .send({ currentPassword: 'WrongPassword1', newPassword: 'NewPassword123' });

      expect(response.status).toBe(401);
    });

    it('blocks non-admin from listing or creating users', async () => {
      const listRes = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`);
      expect(listRes.status).toBe(403);

      const createRes = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${tokenFor(IDS.engineer)}`)
        .send({
          name: 'New Eng',
          email: 'neweng@devdesk.test',
          password: 'Password123',
          role: 'engineer',
        });
      expect(createRes.status).toBe(403);
    });

    it('allows admin to list engineers with workload counts', async () => {
      vi.spyOn(User, 'find').mockReturnValue(mockFindChain([usersById[IDS.engineer]]));
      vi.spyOn(Incident, 'aggregate').mockResolvedValue([{ _id: IDS.engineer, activeCount: 4 }]);

      const response = await request(app)
        .get('/api/v1/users/engineers')
        .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`);

      expect(response.status).toBe(200);
      expect(response.body.data.engineers[0].activeIncidentCount).toBe(4);
    });

    it('prevents admin from deactivating their own account', async () => {
      const response = await request(app)
        .patch(`/api/v1/users/${IDS.admin}`)
        .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`)
        .send({ isActive: false });

      expect(response.status).toBe(400);
      expect(response.body.message).toMatch(/own account/i);
    });

    it('filters users by department (case-insensitive) for admin', async () => {
      const findSpy = vi.spyOn(User, 'find').mockReturnValue(mockFindChain([usersById[IDS.engineer]]));
      vi.spyOn(User, 'countDocuments').mockResolvedValue(1);

      const response = await request(app)
        .get('/api/v1/users?department=Engineering&isActive=true')
        .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`);

      expect(response.status).toBe(200);
      expect(response.body.data.users).toHaveLength(1);
      expect(findSpy.mock.calls[0][0].isActive).toBe(true);
      expect(findSpy.mock.calls[0][0].department).toBeInstanceOf(RegExp);
    });
  });

  describe('SLA Policy API', () => {
    it('lists merged default and custom SLA policies for authenticated users', async () => {
      vi.spyOn(SLA, 'find').mockReturnValue({
        lean: vi.fn().mockResolvedValue([
          { _id: 'sla1', priority: 'critical', responseTime: 0.5, resolutionTime: 2, updatedAt: new Date() },
        ]),
      });

      const response = await request(app)
        .get('/api/v1/sla')
        .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`);

      expect(response.status).toBe(200);
      expect(response.body.data.policies).toHaveLength(4);
      const critical = response.body.data.policies.find((p) => p.priority === 'critical');
      const low = response.body.data.policies.find((p) => p.priority === 'low');
      expect(critical.isCustom).toBe(true);
      expect(critical.resolutionTime).toBe(2);
      expect(low.isCustom).toBe(false);
    });

    it('blocks non-admins from updating SLA policies and validates resolutionTime >= responseTime', async () => {
      const forbidden = await request(app)
        .put('/api/v1/sla/high')
        .set('Authorization', `Bearer ${tokenFor(IDS.engineer)}`)
        .send({ responseTime: 1, resolutionTime: 6 });
      expect(forbidden.status).toBe(403);

      const invalid = await request(app)
        .put('/api/v1/sla/high')
        .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`)
        .send({ responseTime: 10, resolutionTime: 4 });
      expect(invalid.status).toBe(400);
    });
  });

  describe('Dashboard API', () => {
    it('returns admin dashboard summary and breakdowns', async () => {
      vi.spyOn(Incident, 'countDocuments')
        .mockResolvedValueOnce(12)
        .mockResolvedValueOnce(7)
        .mockResolvedValueOnce(3)
        .mockResolvedValueOnce(5)
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(1);
      vi.spyOn(User, 'countDocuments').mockResolvedValueOnce(20).mockResolvedValueOnce(5);
      vi.spyOn(Incident, 'aggregate')
        .mockResolvedValueOnce([{ _id: 'open', count: 4 }])
        .mockResolvedValueOnce([{ _id: 'high', count: 3 }])
        .mockResolvedValueOnce([{ _id: 'Network', count: 5 }])
        .mockResolvedValueOnce([{ _id: 'Engineering', count: 6 }])
        .mockResolvedValueOnce([{ _id: '2026-12-20', count: 2 }])
        .mockResolvedValueOnce([{ totalCompleted: 5, metSla: 4, avgResolutionMs: 7200000 }])
        .mockResolvedValueOnce([{ engineerId: IDS.engineer, name: 'Alice Eng', activeCount: 3 }]);
      vi.spyOn(Incident, 'find').mockReturnValue(mockFindChain([]));
      vi.spyOn(ActivityLog, 'find').mockReturnValue(mockFindChain([]));
      vi.spyOn(Incident, 'distinct').mockResolvedValue(['Engineering', 'IT Support']);

      const response = await request(app)
        .get('/api/v1/dashboard?days=30&department=Engineering&priority=high&status=open')
        .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`);

      expect(response.status).toBe(200);
      expect(response.body.data.role).toBe(ROLES.ADMIN);
      expect(response.body.data.days).toBe(30);
      expect(response.body.data.availableDepartments).toEqual(['Engineering', 'IT Support']);
      expect(response.body.data.summary).toEqual({
        totalIncidents: 12,
        openIncidents: 7,
        inProgressIncidents: 3,
        resolvedIncidents: 5,
        overdueIncidents: 2,
        criticalIncidents: 1,
        totalEmployees: 20,
        totalEngineers: 5,
        slaCompliancePercent: 80,
        avgResolutionHours: 2,
      });
      expect(response.body.data.departmentBreakdown).toEqual([
        { department: 'Engineering', count: 6 },
      ]);
      expect(response.body.data.incidentTrends).toEqual([
        { date: '2026-12-20', count: 2 },
      ]);
      expect(response.body.data.engineerWorkload).toEqual([
        { engineerId: IDS.engineer, name: 'Alice Eng', activeCount: 3 },
      ]);
    });

    it('returns engineer dashboard scoped to assigned incidents', async () => {
      vi.spyOn(Incident, 'countDocuments')
        .mockResolvedValueOnce(6)
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(3)
        .mockResolvedValueOnce(1);
      vi.spyOn(Incident, 'aggregate').mockResolvedValue([{ _id: 'critical', count: 1 }]);
      vi.spyOn(Incident, 'find').mockReturnValue(mockFindChain([]));

      const response = await request(app)
        .get('/api/v1/dashboard')
        .set('Authorization', `Bearer ${tokenFor(IDS.engineer)}`);

      expect(response.status).toBe(200);
      expect(response.body.data.role).toBe(ROLES.ENGINEER);
      expect(response.body.data.summary.assignedIncidents).toBe(6);
      expect(response.body.data.summary.highPriorityIncidents).toBe(2);
    });

    it('returns employee dashboard scoped to own incidents', async () => {
      vi.spyOn(Incident, 'countDocuments')
        .mockResolvedValueOnce(3)
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(1);
      vi.spyOn(Incident, 'find')
        .mockReturnValueOnce(mockFindChain([]))
        .mockReturnValueOnce(mockFindChain([{ _id: '607f1f77bcf86cd799439011' }]));
      vi.spyOn(ActivityLog, 'find').mockReturnValue(mockFindChain([]));

      const response = await request(app)
        .get('/api/v1/dashboard')
        .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`);

      expect(response.status).toBe(200);
      expect(response.body.data.role).toBe(ROLES.EMPLOYEE);
      expect(response.body.data.summary).toEqual({
        myIncidents: 3,
        openRequests: 2,
        resolvedRequests: 1,
      });
    });
  });
});
