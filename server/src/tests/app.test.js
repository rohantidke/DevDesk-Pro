import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../app.js';

describe('DevDesk Pro API foundation', () => {
  describe('GET /api/v1/health', () => {
    it('returns 200 with name, ok status, and a valid timestamp', async () => {
      const response = await request(app).get('/api/v1/health');

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toMatch(/application\/json/);
      expect(response.body).toHaveProperty('name');
      expect(typeof response.body.name).toBe('string');
      expect(response.body.name.length).toBeGreaterThan(0);
      expect(response.body).toHaveProperty('status', 'ok');
      expect(response.body).toHaveProperty('timestamp');
      expect(Number.isNaN(Date.parse(response.body.timestamp))).toBe(false);
      expect(response.headers['x-request-id']).toBeTruthy();
    });

    it('GET /api/v1/health/ready returns 503 when MongoDB is disconnected', async () => {
      const response = await request(app).get('/api/v1/health/ready');

      expect(response.status).toBe(503);
      expect(response.body.status).toBe('unavailable');
      expect(response.body.database).toBe('disconnected');
    });
  });

  describe('Not-found handling', () => {
    it('returns 404 with a JSON error message for an unknown API route', async () => {
      const response = await request(app).get('/api/v1/does-not-exist');

      expect(response.status).toBe(404);
      expect(response.headers['content-type']).toMatch(/application\/json/);
      expect(response.body).toEqual({
        success: false,
        message: 'Route not found: GET /api/v1/does-not-exist',
      });
    });
  });

  describe('Invalid JSON handling', () => {
    it('returns 400 with a structured JSON error for malformed JSON payloads', async () => {
      const response = await request(app)
        .post('/api/v1/health')
        .set('Content-Type', 'application/json')
        .send('{invalid json');

      expect(response.status).toBe(400);
      expect(response.headers['content-type']).toMatch(/application\/json/);
      expect(response.body).toEqual({
        success: false,
        message: 'Invalid JSON payload.',
      });
    });
  });
});
