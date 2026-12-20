import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../app.js';
import { ActivityLog } from '../models/activityLog.model.js';
import { Comment } from '../models/comment.model.js';
import { Counter } from '../models/counter.model.js';
import { Incident } from '../models/incident.model.js';
import { Notification } from '../models/notification.model.js';
import { SLA } from '../models/sla.model.js';
import { User } from '../models/user.model.js';
import { ROLES } from '../utils/constants.js';

const TEST_SECRET = 'test-only-jwt-secret-key-for-incidents-12345';

const IDS = {
  admin: '507f1f77bcf86cd799439001',
  engineer: '507f1f77bcf86cd799439002',
  otherEngineer: '507f1f77bcf86cd799439003',
  inactiveEngineer: '507f1f77bcf86cd799439004',
  employee: '507f1f77bcf86cd799439005',
  otherEmployee: '507f1f77bcf86cd799439006',
  incident1: '607f1f77bcf86cd799439011',
  incident2: '607f1f77bcf86cd799439012',
  missingIncident: '607f1f77bcf86cd799439099',
};

const makeUser = (overrides = {}) => {
  const user = {
    _id: IDS.employee,
    name: 'Test User',
    email: 'user@devdesk.test',
    role: ROLES.EMPLOYEE,
    department: 'Engineering',
    jobTitle: 'Staff',
    isActive: true,
    ...overrides,
  };

  return {
    ...user,
    toJSON() {
      return { ...user };
    },
  };
};

const usersById = {
  [IDS.admin]: makeUser({ _id: IDS.admin, name: 'Admin User', role: ROLES.ADMIN }),
  [IDS.engineer]: makeUser({ _id: IDS.engineer, name: 'Alice Engineer', role: ROLES.ENGINEER }),
  [IDS.otherEngineer]: makeUser({
    _id: IDS.otherEngineer,
    name: 'Bob Engineer',
    role: ROLES.ENGINEER,
  }),
  [IDS.inactiveEngineer]: makeUser({
    _id: IDS.inactiveEngineer,
    name: 'Inactive Engineer',
    role: ROLES.ENGINEER,
    isActive: false,
  }),
  [IDS.employee]: makeUser({ _id: IDS.employee, name: 'Carol Employee', role: ROLES.EMPLOYEE }),
  [IDS.otherEmployee]: makeUser({
    _id: IDS.otherEmployee,
    name: 'Dave Employee',
    role: ROLES.EMPLOYEE,
  }),
};

const makeIncident = (overrides = {}) => {
  const data = {
    _id: IDS.incident1,
    incidentId: 'INC-2026-0001',
    title: 'VPN gateway timeout',
    description: 'Remote users are experiencing frequent VPN timeouts since morning.',
    category: 'Network',
    priority: 'medium',
    status: 'open',
    reporter: IDS.employee,
    assignedEngineer: null,
    department: 'Engineering',
    responseDueAt: new Date('2026-01-01T14:00:00.000Z'),
    dueDate: new Date('2026-01-02T10:00:00.000Z'),
    firstResponseAt: null,
    resolvedAt: null,
    closedAt: null,
    resolution: '',
    createdAt: new Date('2026-01-01T10:00:00.000Z'),
    updatedAt: new Date('2026-01-01T10:00:00.000Z'),
    ...overrides,
  };

  return {
    save: vi.fn().mockImplementation(async function save() {
      return this;
    }),
    ...data,
    toJSON() {
      const { save: _save, toJSON: _toJSON, ...rest } = this;
      return { ...rest };
    },
  };
};

const tokenFor = (userId) => {
  const user = usersById[userId];
  return jwt.sign({ sub: user._id, role: user.role }, TEST_SECRET, { expiresIn: '1h' });
};

const mockFindQueryChain = (docs) => {
  const query = {
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    populate: vi.fn().mockImplementation(() => query),
    then: (resolve, reject) => Promise.resolve(docs).then(resolve, reject),
  };
  return query;
};

const mockPopulateDoc = (doc) => {
  const query = {
    populate: vi.fn().mockImplementation(() => query),
    then: (resolve, reject) => Promise.resolve(doc).then(resolve, reject),
  };
  return query;
};

describe('Incident Management API', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = TEST_SECRET;
    process.env.JWT_EXPIRES_IN = '1h';

    vi.spyOn(User, 'findById').mockImplementation(async (id) => usersById[String(id)] || null);
    vi.spyOn(ActivityLog, 'create').mockResolvedValue({});
    vi.spyOn(Notification, 'create').mockResolvedValue({});
    vi.spyOn(SLA, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('1. creates an incident with server-generated ID, reporter, open status, and SLA dueDate', async () => {
    const year = new Date().getUTCFullYear();
    vi.spyOn(Counter, 'getNextSequence').mockResolvedValue(1);
    const createSpy = vi.spyOn(Incident, 'create').mockImplementation(async (payload) =>
      makeIncident({ ...payload, incidentId: payload.incidentId }),
    );

    const response = await request(app)
      .post('/api/v1/incidents')
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`)
      .send({
        title: 'Laptop fails to boot',
        description: 'My company laptop shows a blue screen right after login.',
        category: 'Hardware',
        priority: 'High',
        department: 'Engineering',
        reporter: IDS.otherEmployee,
        status: 'closed',
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.incident.incidentId).toBe(`INC-${year}-0001`);
    expect(response.body.data.incident.status).toBe('open');
    expect(response.body.data.incident.priority).toBe('high');
    expect(response.body.data.incident.reporter).toBe(IDS.employee);
    expect(response.body.data.incident.sla).toBeDefined();
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        reporter: IDS.employee,
        status: 'open',
      }),
    );
    expect(ActivityLog.create).toHaveBeenCalledTimes(1);
  });

  it('2. rejects invalid incident creation payloads with 400', async () => {
    const response = await request(app)
      .post('/api/v1/incidents')
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`)
      .send({
        title: 'Hi',
        description: 'Too short',
        category: 'InvalidCat',
        priority: 'urgent',
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(Array.isArray(response.body.errors)).toBe(true);
  });

  it('3. rejects unauthenticated requests with 401', async () => {
    const response = await request(app).get('/api/v1/incidents');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it('4. rejects employee attempts to assign an engineer with 403', async () => {
    const response = await request(app)
      .patch(`/api/v1/incidents/${IDS.incident1}/assign`)
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`)
      .send({ engineerId: IDS.engineer });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('5. allows admin to assign an active engineer and transitions open to assigned', async () => {
    const doc = makeIncident({ status: 'open', assignedEngineer: null });
    vi.spyOn(Incident, 'findById').mockResolvedValue(doc);

    const response = await request(app)
      .patch(`/api/v1/incidents/${IDS.incident1}/assign`)
      .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`)
      .send({ engineerId: IDS.engineer });

    expect(response.status).toBe(200);
    expect(response.body.data.incident.assignedEngineer).toBe(IDS.engineer);
    expect(response.body.data.incident.status).toBe('assigned');
    expect(doc.save).toHaveBeenCalledTimes(1);
    expect(ActivityLog.create).toHaveBeenCalledTimes(1);
  });

  it('6. rejects assigning an inactive engineer with 400', async () => {
    vi.spyOn(Incident, 'findById').mockResolvedValue(makeIncident());

    const response = await request(app)
      .patch(`/api/v1/incidents/${IDS.incident1}/assign`)
      .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`)
      .send({ engineerId: IDS.inactiveEngineer });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/inactive/i);
  });

  it('7. updates an incident successfully for permitted fields', async () => {
    const doc = makeIncident({ reporter: IDS.employee, status: 'open' });
    vi.spyOn(Incident, 'findById').mockResolvedValue(doc);

    const response = await request(app)
      .patch(`/api/v1/incidents/${IDS.incident1}`)
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`)
      .send({ title: 'VPN gateway timeout on Windows 11' });

    expect(response.status).toBe(200);
    expect(response.body.data.incident.title).toBe('VPN gateway timeout on Windows 11');
    expect(doc.save).toHaveBeenCalledTimes(1);
  });

  it('8. updates priority and recalculates SLA deadline using SLA policy when configured', async () => {
    const doc = makeIncident({ priority: 'low', assignedEngineer: IDS.engineer });
    vi.spyOn(Incident, 'findById').mockResolvedValue(doc);
    vi.spyOn(SLA, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        priority: 'critical',
        responseTime: 0.5,
        resolutionTime: 2,
      }),
    });

    const response = await request(app)
      .patch(`/api/v1/incidents/${IDS.incident1}/priority`)
      .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`)
      .send({ priority: 'Critical' });

    expect(response.status).toBe(200);
    expect(response.body.data.incident.priority).toBe('critical');
    expect(new Date(response.body.data.incident.dueDate).toISOString()).toBe(
      '2026-01-01T12:00:00.000Z',
    );
    expect(ActivityLog.create).toHaveBeenCalledTimes(1);
  });

  it('9. updates status through a valid workflow transition and sets resolution details', async () => {
    const doc = makeIncident({ status: 'in_progress', assignedEngineer: IDS.engineer });
    vi.spyOn(Incident, 'findById').mockResolvedValue(doc);

    const response = await request(app)
      .patch(`/api/v1/incidents/${IDS.incident1}/status`)
      .set('Authorization', `Bearer ${tokenFor(IDS.engineer)}`)
      .send({
        status: 'Resolved',
        resolution: 'Reset VPN gateway session cache and verified reconnect.',
      });

    expect(response.status).toBe(200);
    expect(response.body.data.incident.status).toBe('resolved');
    expect(response.body.data.incident.resolution).toMatch(/Reset VPN gateway/);
    expect(response.body.data.incident.resolvedAt).toBeTruthy();
  });

  it('10. rejects invalid status transitions with 400', async () => {
    const doc = makeIncident({ status: 'open', assignedEngineer: IDS.engineer });
    vi.spyOn(Incident, 'findById').mockResolvedValue(doc);

    const response = await request(app)
      .patch(`/api/v1/incidents/${IDS.incident1}/status`)
      .set('Authorization', `Bearer ${tokenFor(IDS.engineer)}`)
      .send({ status: 'resolved' });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/invalid status transition/i);
  });

  it('11-13. supports search, priority filter, and pagination metadata', async () => {
    const findSpy = vi
      .spyOn(Incident, 'find')
      .mockReturnValue(mockFindQueryChain([makeIncident({ priority: 'high' })]));
    vi.spyOn(Incident, 'countDocuments').mockResolvedValue(25);

    const response = await request(app)
      .get('/api/v1/incidents?search=VPN&priority=high&page=2&limit=10')
      .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`);

    expect(response.status).toBe(200);
    expect(response.body.data.incidents).toHaveLength(1);
    expect(response.body.meta.pagination).toEqual({
      total: 25,
      page: 2,
      totalPages: 3,
      limit: 10,
    });

    const appliedFilter = findSpy.mock.calls[0][0];
    expect(appliedFilter.priority).toBe('high');
    expect(Array.isArray(appliedFilter.$or)).toBe(true);
  });

  it('14. prevents an employee from accessing another employee incident', async () => {
    vi.spyOn(Incident, 'findById').mockReturnValue(
      mockPopulateDoc(makeIncident({ reporter: IDS.otherEmployee })),
    );

    const response = await request(app)
      .get(`/api/v1/incidents/${IDS.incident1}`)
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`);

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('15. prevents an engineer from accessing an incident not assigned to them', async () => {
    vi.spyOn(Incident, 'findById').mockReturnValue(
      mockPopulateDoc(makeIncident({ assignedEngineer: IDS.otherEngineer })),
    );

    const response = await request(app)
      .get(`/api/v1/incidents/${IDS.incident1}`)
      .set('Authorization', `Bearer ${tokenFor(IDS.engineer)}`);

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('16. allows admin to view all incidents without reporter/engineer restriction', async () => {
    const findSpy = vi
      .spyOn(Incident, 'find')
      .mockReturnValue(mockFindQueryChain([makeIncident(), makeIncident({ _id: IDS.incident2 })]));
    vi.spyOn(Incident, 'countDocuments').mockResolvedValue(2);

    const response = await request(app)
      .get('/api/v1/incidents')
      .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`);

    expect(response.status).toBe(200);
    expect(response.body.data.incidents).toHaveLength(2);
    expect(findSpy.mock.calls[0][0]).toEqual({});
  });

  it('17. enforces admin-only deletion and removes related comments and activity logs', async () => {
    const forbidden = await request(app)
      .delete(`/api/v1/incidents/${IDS.incident1}`)
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`);
    expect(forbidden.status).toBe(403);

    vi.spyOn(Incident, 'findByIdAndDelete').mockResolvedValue(makeIncident());
    const commentDeleteSpy = vi.spyOn(Comment, 'deleteMany').mockResolvedValue({});
    const logDeleteSpy = vi.spyOn(ActivityLog, 'deleteMany').mockResolvedValue({});

    const response = await request(app)
      .delete(`/api/v1/incidents/${IDS.incident1}`)
      .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(commentDeleteSpy).toHaveBeenCalledTimes(1);
    expect(logDeleteSpy).toHaveBeenCalledTimes(1);
  });

  it('18. returns 404 for nonexistent incident IDs and 400 for malformed IDs', async () => {
    vi.spyOn(Incident, 'findById').mockReturnValue(mockPopulateDoc(null));

    const notFound = await request(app)
      .get(`/api/v1/incidents/${IDS.missingIncident}`)
      .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`);
    expect(notFound.status).toBe(404);

    const badId = await request(app)
      .get('/api/v1/incidents/not-an-object-id')
      .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`);
    expect(badId.status).toBe(400);
  });

  it('casts string reporter/assignedEngineer IDs to ObjectId in priority-sort aggregation', async () => {
    const aggSpy = vi
      .spyOn(Incident, 'aggregate')
      .mockResolvedValue([{ items: [], count: [] }]);

    const res = await request(app)
      .get(`/api/v1/incidents?sortBy=priority&sortOrder=desc&reporter=${IDS.employee}`)
      .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`);

    expect(res.status).toBe(200);
    const matchStage = aggSpy.mock.calls[0][0][0].$match;
    expect(matchStage.reporter).toBeInstanceOf(mongoose.Types.ObjectId);
    expect(String(matchStage.reporter)).toBe(IDS.employee);
  });

  it('applies from/to date range filters on createdAt', async () => {
    const findSpy = vi.spyOn(Incident, 'find').mockReturnValue(mockFindQueryChain([]));
    vi.spyOn(Incident, 'countDocuments').mockResolvedValue(0);

    const res = await request(app)
      .get('/api/v1/incidents?from=2026-01-01&to=2026-01-31')
      .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`);

    expect(res.status).toBe(200);
    const appliedFilter = findSpy.mock.calls[0][0];
    expect(appliedFilter.createdAt.$gte).toEqual(new Date('2026-01-01T00:00:00.000Z'));
    expect(appliedFilter.createdAt.$lte).toEqual(new Date('2026-01-31T23:59:59.999Z'));
  });
});
