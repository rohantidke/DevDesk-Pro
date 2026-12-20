import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { ActivityLog } from '../models/activityLog.model.js';
import { Comment } from '../models/comment.model.js';
import { Counter } from '../models/counter.model.js';
import { Incident } from '../models/incident.model.js';
import { SLA } from '../models/sla.model.js';
import { User } from '../models/user.model.js';
import {
  ACTIVITY_ACTIONS,
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  ROLES,
} from '../utils/constants.js';

describe('Mongoose model validation (no DB connection)', () => {
  describe('User model', () => {
    it('validates a valid User, normalizes email, and strips password in toJSON', () => {
      const user = new User({
        name: 'Ada Lovelace',
        email: 'ADA@EXAMPLE.COM',
        password: 'StrongPassword123!',
        role: ROLES.ENGINEER,
        department: 'IT Operations',
      });

      expect(user.validateSync()).toBeUndefined();
      expect(user.email).toBe('ada@example.com');
      expect(user.isActive).toBe(true);
      expect(user.preferences.theme).toBe('system');
      expect(user.preferences.notifications.incidentAssigned).toBe(true);
      expect(user.preferences.notifications.statusChanged).toBe(true);
      expect(user.preferences.notifications.priorityChanged).toBe(true);
      expect(user.preferences.notifications.commentAdded).toBe(true);
      expect(user.preferences.notifications.slaAlerts).toBe(true);

      const json = user.toJSON();
      expect(json.password).toBeUndefined();
      expect(json.__v).toBeUndefined();
    });

    it('rejects invalid theme preference enum', () => {
      const user = new User({
        name: 'Alan Turing',
        email: 'alan@example.com',
        password: 'StrongPassword123!',
        preferences: { theme: 'neon' },
      });

      const err = user.validateSync();
      expect(err?.errors?.['preferences.theme']).toBeDefined();
    });

    it('rejects invalid name, email, password, and role', () => {
      const user = new User({
        name: 'A',
        email: 'not-an-email',
        password: 'short',
        role: 'superadmin',
      });

      const err = user.validateSync();
      expect(err?.errors?.name).toBeDefined();
      expect(err?.errors?.email).toBeDefined();
      expect(err?.errors?.password).toBeDefined();
      expect(err?.errors?.role).toBeDefined();
    });

    it('compares passwords using bcrypt hashes without plaintext matching', async () => {
      const hashed = await bcrypt.hash('SecretPass123!', 4);
      const user = new User({
        name: 'Grace Hopper',
        email: 'grace@example.com',
        password: hashed,
      });

      expect(await user.comparePassword('SecretPass123!')).toBe(true);
      expect(await user.comparePassword('WrongPassword!')).toBe(false);
    });
  });

  describe('Incident model', () => {
    it('validates a valid Incident and enforces lowercase priority/status and uppercase incidentId', () => {
      const userId = new mongoose.Types.ObjectId();
      const now = new Date();
      const later = new Date(now.getTime() + 8 * 3600 * 1000);

      const incident = new Incident({
        incidentId: 'inc-0001',
        title: 'VPN unreachable from remote office',
        description: 'Multiple engineers cannot establish VPN connections since 09:00 UTC.',
        category: 'Network',
        priority: INCIDENT_PRIORITIES.HIGH,
        status: INCIDENT_STATUSES.IN_PROGRESS,
        reporter: userId,
        department: 'Engineering',
        responseDueAt: now,
        dueDate: later,
        resolution: '',
      });

      expect(incident.validateSync()).toBeUndefined();
      expect(incident.incidentId).toBe('INC-0001');
      expect(incident.priority).toBe('high');
      expect(incident.status).toBe('in_progress');
      expect(incident.toJSON().__v).toBeUndefined();
    });

    it('rejects invalid enums and missing required fields', () => {
      const incident = new Incident({
        incidentId: 'INC-0002',
        title: 'Hi',
        description: 'Too short',
        category: 'UnknownCategory',
        priority: 'urgent',
        status: 'waiting',
      });

      const err = incident.validateSync();
      expect(err?.errors?.title).toBeDefined();
      expect(err?.errors?.description).toBeDefined();
      expect(err?.errors?.category).toBeDefined();
      expect(err?.errors?.priority).toBeDefined();
      expect(err?.errors?.status).toBeDefined();
      expect(err?.errors?.reporter).toBeDefined();
      expect(err?.errors?.responseDueAt).toBeDefined();
      expect(err?.errors?.dueDate).toBeDefined();
    });
  });

  describe('Comment model', () => {
    it('validates a valid Comment and rejects empty/whitespace content', () => {
      const id = new mongoose.Types.ObjectId();

      const valid = new Comment({
        incident: id,
        author: id,
        content: 'Investigating firewall rules now.',
      });
      expect(valid.validateSync()).toBeUndefined();
      expect(valid.isInternal).toBe(false);

      const invalid = new Comment({ incident: id, author: id, content: '   ' });
      expect(invalid.validateSync()?.errors?.content).toBeDefined();
    });
  });

  describe('ActivityLog model', () => {
    it('validates a valid ActivityLog entry with previousValue and newValue', () => {
      const id = new mongoose.Types.ObjectId();

      const valid = new ActivityLog({
        incident: id,
        user: id,
        action: ACTIVITY_ACTIONS.STATUS_CHANGED,
        description: 'Status changed from open to assigned.',
        previousValue: 'open',
        newValue: 'assigned',
      });
      expect(valid.validateSync()).toBeUndefined();

      const invalid = new ActivityLog({
        incident: id,
        user: id,
        action: 'unknown_action',
        description: 'Invalid entry.',
      });
      expect(invalid.validateSync()?.errors?.action).toBeDefined();
    });
  });

  describe('SLA model', () => {
    it('validates a valid SLA policy', () => {
      const sla = new SLA({
        priority: INCIDENT_PRIORITIES.CRITICAL,
        responseTime: 1,
        resolutionTime: 4,
      });

      expect(sla.validateSync()).toBeUndefined();
      expect(sla.toJSON().__v).toBeUndefined();
    });

    it('rejects invalid priority and resolutionTime shorter than responseTime', () => {
      const invalid = new SLA({
        priority: 'urgent',
        responseTime: 6,
        resolutionTime: 2,
      });

      const err = invalid.validateSync();
      expect(err?.errors?.priority).toBeDefined();
      expect(err?.errors?.resolutionTime).toBeDefined();
    });
  });

  describe('Counter model', () => {
    it('validates a valid Counter document', () => {
      const counter = new Counter({ _id: 'incident', seq: 1 });
      expect(counter.validateSync()).toBeUndefined();
    });
  });
});
