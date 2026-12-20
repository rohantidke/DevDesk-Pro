import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../app.js';
import { authorize } from '../middleware/auth.middleware.js';
import { User } from '../models/user.model.js';
import { ROLES } from '../utils/constants.js';

const TEST_SECRET = 'test-only-jwt-secret-key-for-vitest-123456';

const makeMockUser = (overrides = {}) => {
  const base = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Test Employee',
    email: 'employee@devdesk.test',
    role: ROLES.EMPLOYEE,
    department: 'IT Support',
    jobTitle: 'Analyst',
    isActive: true,
    lastLoginAt: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };

  return {
    password: '$2b$12$fakehashedpasswordvalue',
    comparePassword: vi.fn().mockResolvedValue(true),
    save: vi.fn().mockResolvedValue(undefined),
    ...base,
    toJSON() {
      const safe = { ...base };
      delete safe.comparePassword;
      delete safe.save;
      delete safe.password;
      return safe;
    },
  };
};

describe('Authentication and RBAC', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = TEST_SECRET;
    process.env.JWT_EXPIRES_IN = '1h';
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('POST /api/v1/auth/register', () => {
    it('registers a new user, normalizes email, forces employee role, and hides password', async () => {
      const mockCreatedUser = makeMockUser({
        email: 'new.user@devdesk.test',
        name: 'New User',
        department: 'Engineering',
      });

      vi.spyOn(User, 'findOne').mockReturnValue({
        lean: vi.fn().mockResolvedValue(null),
      });
      const createSpy = vi.spyOn(User, 'create').mockResolvedValue(mockCreatedUser);

      const response = await request(app).post('/api/v1/auth/register').send({
        name: 'New User',
        email: '  NEW.USER@DEVDESK.TEST  ',
        password: 'Password123',
        department: 'Engineering',
        role: 'admin',
        isActive: false,
      });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeTruthy();
      expect(response.body.data.user.role).toBe(ROLES.EMPLOYEE);
      expect(response.body.data.user.email).toBe('new.user@devdesk.test');
      expect(response.body.data.user.password).toBeUndefined();

      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'new.user@devdesk.test',
          role: ROLES.EMPLOYEE,
          isActive: true,
        }),
      );
    });

    it('rejects duplicate email registration with 409', async () => {
      vi.spyOn(User, 'findOne').mockReturnValue({
        lean: vi.fn().mockResolvedValue({ _id: 'existing-id' }),
      });

      const response = await request(app).post('/api/v1/auth/register').send({
        name: 'Duplicate User',
        email: 'employee@devdesk.test',
        password: 'Password123',
        department: 'Finance',
      });

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
    });

    it('rejects invalid registration input with 400 and structured errors', async () => {
      const response = await request(app).post('/api/v1/auth/register').send({
        name: 'A',
        email: 'invalid-email',
        password: 'weak',
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(Array.isArray(response.body.errors)).toBe(true);
      expect(response.body.errors.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('logs in with valid credentials and returns JWT without password hash', async () => {
      const mockUser = makeMockUser();
      vi.spyOn(User, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue(mockUser),
      });

      const response = await request(app).post('/api/v1/auth/login').send({
        email: 'EMPLOYEE@DEVDESK.TEST',
        password: 'Password123',
      });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeTruthy();
      expect(response.body.data.user.password).toBeUndefined();
      expect(mockUser.save).toHaveBeenCalledTimes(1);
    });

    it('rejects incorrect password with generic 401 message', async () => {
      const mockUser = makeMockUser({
        comparePassword: vi.fn().mockResolvedValue(false),
      });
      vi.spyOn(User, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue(mockUser),
      });

      const response = await request(app).post('/api/v1/auth/login').send({
        email: 'employee@devdesk.test',
        password: 'WrongPassword123',
      });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid email or password.');
    });

    it('rejects login for inactive users with 403', async () => {
      const mockUser = makeMockUser({ isActive: false });
      vi.spyOn(User, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue(mockUser),
      });

      const response = await request(app).post('/api/v1/auth/login').send({
        email: 'employee@devdesk.test',
        password: 'Password123',
      });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/auth/me and JWT middleware', () => {
    it('rejects requests without a Bearer token with 401', async () => {
      const response = await request(app).get('/api/v1/auth/me');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('rejects invalid JWTs with 401', async () => {
      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer not-a-valid-token');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('rejects expired JWTs with 401', async () => {
      const expiredToken = jwt.sign(
        { sub: '507f1f77bcf86cd799439011', role: ROLES.EMPLOYEE },
        TEST_SECRET,
        { expiresIn: '-1s' },
      );

      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/expired/i);
    });

    it('rejects inactive users presenting a valid JWT with 403', async () => {
      const token = jwt.sign(
        { sub: '507f1f77bcf86cd799439011', role: ROLES.EMPLOYEE },
        TEST_SECRET,
        { expiresIn: '1h' },
      );
      vi.spyOn(User, 'findById').mockResolvedValue(makeMockUser({ isActive: false }));

      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it('returns safe profile for an authenticated active user', async () => {
      const mockUser = makeMockUser();
      const token = jwt.sign({ sub: mockUser._id, role: mockUser.role }, TEST_SECRET, {
        expiresIn: '1h',
      });
      vi.spyOn(User, 'findById').mockResolvedValue(mockUser);

      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe('employee@devdesk.test');
      expect(response.body.data.user.password).toBeUndefined();
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('acknowledges stateless JWT logout for authenticated users', async () => {
      const mockUser = makeMockUser();
      const token = jwt.sign({ sub: mockUser._id, role: mockUser.role }, TEST_SECRET, {
        expiresIn: '1h',
      });
      vi.spyOn(User, 'findById').mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toMatch(/stateless/i);
    });
  });

  describe('authorize RBAC middleware', () => {
    it('calls next() without error when user role is permitted', () => {
      const middleware = authorize(ROLES.ADMIN, ROLES.ENGINEER);
      const next = vi.fn();

      middleware({ user: { role: ROLES.ENGINEER } }, {}, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith();
    });

    it('passes a 403 ApiError when user role is not permitted', () => {
      const middleware = authorize(ROLES.ADMIN);
      const next = vi.fn();

      middleware({ user: { role: ROLES.EMPLOYEE } }, {}, next);

      expect(next).toHaveBeenCalledTimes(1);
      const err = next.mock.calls[0][0];
      expect(err.statusCode).toBe(403);
    });

    it('passes a 401 ApiError when req.user is missing', () => {
      const middleware = authorize(ROLES.ADMIN);
      const next = vi.fn();

      middleware({}, {}, next);

      expect(next).toHaveBeenCalledTimes(1);
      const err = next.mock.calls[0][0];
      expect(err.statusCode).toBe(401);
    });
  });
});
