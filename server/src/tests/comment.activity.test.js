import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../app.js';
import { ActivityLog } from '../models/activityLog.model.js';
import { Comment } from '../models/comment.model.js';
import { Incident } from '../models/incident.model.js';
import { Notification } from '../models/notification.model.js';
import { User } from '../models/user.model.js';
import { ROLES } from '../utils/constants.js';

const TEST_SECRET = 'test-only-jwt-secret-key-for-comments-12345';

const IDS = {
  admin: '507f1f77bcf86cd799439001',
  engineer: '507f1f77bcf86cd799439002',
  employee: '507f1f77bcf86cd799439005',
  otherEmployee: '507f1f77bcf86cd799439006',
  incident: '607f1f77bcf86cd799439011',
  comment: '707f1f77bcf86cd799439021',
};

const makeUser = (overrides = {}) => {
  const user = {
    _id: IDS.employee,
    name: 'Test User',
    email: 'user@devdesk.test',
    role: ROLES.EMPLOYEE,
    department: 'Engineering',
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
  [IDS.admin]: makeUser({ _id: IDS.admin, name: 'Admin', role: ROLES.ADMIN }),
  [IDS.engineer]: makeUser({ _id: IDS.engineer, name: 'Engineer', role: ROLES.ENGINEER }),
  [IDS.employee]: makeUser({ _id: IDS.employee, name: 'Employee', role: ROLES.EMPLOYEE }),
  [IDS.otherEmployee]: makeUser({
    _id: IDS.otherEmployee,
    name: 'Other Employee',
    role: ROLES.EMPLOYEE,
  }),
};

const tokenFor = (userId) => {
  const user = usersById[userId];
  return jwt.sign({ sub: user._id, role: user.role }, TEST_SECRET, { expiresIn: '1h' });
};

const makeIncident = (overrides = {}) => {
  const data = {
    _id: IDS.incident,
    incidentId: 'INC-2026-0001',
    reporter: IDS.employee,
    assignedEngineer: IDS.engineer,
    firstResponseAt: null,
    ...overrides,
  };

  return {
    save: vi.fn().mockImplementation(async function save() {
      return this;
    }),
    ...data,
  };
};

const makeComment = (overrides = {}) => {
  const data = {
    _id: IDS.comment,
    incident: IDS.incident,
    author: IDS.employee,
    content: 'Initial comment content.',
    isInternal: false,
    editedAt: null,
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

const mockSortedPopulateChain = (docs) => {
  const query = {
    sort: vi.fn().mockReturnThis(),
    populate: vi.fn().mockImplementation(() => query),
    then: (resolve, reject) => Promise.resolve(docs).then(resolve, reject),
  };
  return query;
};

describe('Comments and Activity Logs API', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = TEST_SECRET;
    process.env.JWT_EXPIRES_IN = '1h';

    vi.spyOn(User, 'findById').mockImplementation(async (id) => usersById[String(id)] || null);
    vi.spyOn(ActivityLog, 'create').mockResolvedValue({});
    vi.spyOn(Notification, 'create').mockResolvedValue({});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('adds a comment as assigned engineer, sets firstResponseAt, and logs activity', async () => {
    const incident = makeIncident({ firstResponseAt: null });
    vi.spyOn(Incident, 'findById').mockResolvedValue(incident);
    vi.spyOn(Comment, 'create').mockImplementation(async (payload) =>
      makeComment({ ...payload, author: payload.author }),
    );

    const response = await request(app)
      .post(`/api/v1/incidents/${IDS.incident}/comments`)
      .set('Authorization', `Bearer ${tokenFor(IDS.engineer)}`)
      .send({ content: 'Looking into this now.', isInternal: true });

    expect(response.status).toBe(201);
    expect(response.body.data.comment.isInternal).toBe(true);
    expect(incident.firstResponseAt).toBeTruthy();
    expect(incident.save).toHaveBeenCalledTimes(1);
    expect(ActivityLog.create).toHaveBeenCalledTimes(1);
  });

  it('rejects empty comments with 400', async () => {
    const response = await request(app)
      .post(`/api/v1/incidents/${IDS.incident}/comments`)
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`)
      .send({ content: '   ' });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('prevents employees from posting internal notes with 403', async () => {
    vi.spyOn(Incident, 'findById').mockResolvedValue(makeIncident());

    const response = await request(app)
      .post(`/api/v1/incidents/${IDS.incident}/comments`)
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`)
      .send({ content: 'Secret note', isInternal: true });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('prevents unauthorized users from commenting on another user incident', async () => {
    vi.spyOn(Incident, 'findById').mockResolvedValue(makeIncident({ reporter: IDS.otherEmployee }));

    const response = await request(app)
      .post(`/api/v1/incidents/${IDS.incident}/comments`)
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`)
      .send({ content: 'Trying to comment' });

    expect(response.status).toBe(403);
  });

  it('lists comments chronologically and excludes internal notes for employees', async () => {
    vi.spyOn(Incident, 'findById').mockResolvedValue(makeIncident());
    const findSpy = vi
      .spyOn(Comment, 'find')
      .mockReturnValue(mockSortedPopulateChain([makeComment({ isInternal: false })]));

    const response = await request(app)
      .get(`/api/v1/incidents/${IDS.incident}/comments`)
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`);

    expect(response.status).toBe(200);
    expect(response.body.data.comments).toHaveLength(1);
    expect(findSpy).toHaveBeenCalledWith({ incident: IDS.incident, isInternal: false });
  });

  it('allows author to edit own comment and blocks other users', async () => {
    const comment = makeComment({ author: IDS.employee });
    vi.spyOn(Comment, 'findById').mockResolvedValue(comment);

    const forbidden = await request(app)
      .patch(`/api/v1/comments/${IDS.comment}`)
      .set('Authorization', `Bearer ${tokenFor(IDS.otherEmployee)}`)
      .send({ content: 'Unauthorized edit' });
    expect(forbidden.status).toBe(403);

    const allowed = await request(app)
      .patch(`/api/v1/comments/${IDS.comment}`)
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`)
      .send({ content: 'Updated comment text' });

    expect(allowed.status).toBe(200);
    expect(allowed.body.data.comment.content).toBe('Updated comment text');
    expect(allowed.body.data.comment.editedAt).toBeTruthy();
  });

  it('allows author or admin to delete a comment and blocks non-authors', async () => {
    const comment = makeComment({ author: IDS.employee });
    vi.spyOn(Comment, 'findById').mockResolvedValue(comment);
    vi.spyOn(Comment, 'findByIdAndDelete').mockResolvedValue(comment);

    const forbidden = await request(app)
      .delete(`/api/v1/comments/${IDS.comment}`)
      .set('Authorization', `Bearer ${tokenFor(IDS.engineer)}`);
    expect(forbidden.status).toBe(403);

    const adminDelete = await request(app)
      .delete(`/api/v1/comments/${IDS.comment}`)
      .set('Authorization', `Bearer ${tokenFor(IDS.admin)}`);
    expect(adminDelete.status).toBe(200);
    expect(ActivityLog.create).toHaveBeenCalledTimes(1);
  });

  it('returns activity logs for authorized users and blocks unauthorized users', async () => {
    vi.spyOn(Incident, 'findById').mockResolvedValue(makeIncident({ reporter: IDS.employee }));
    vi.spyOn(ActivityLog, 'find').mockReturnValue(
      mockSortedPopulateChain([
        {
          _id: '807f1f77bcf86cd799439031',
          incident: IDS.incident,
          action: 'incident_created',
          description: 'Incident created.',
        },
      ]),
    );

    const okRes = await request(app)
      .get(`/api/v1/incidents/${IDS.incident}/activity?order=asc`)
      .set('Authorization', `Bearer ${tokenFor(IDS.employee)}`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.activity).toHaveLength(1);

    const deniedRes = await request(app)
      .get(`/api/v1/incidents/${IDS.incident}/activity`)
      .set('Authorization', `Bearer ${tokenFor(IDS.otherEmployee)}`);
    expect(deniedRes.status).toBe(403);
  });
});
