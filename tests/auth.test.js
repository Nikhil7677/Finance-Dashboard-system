/**
 * Auth API Tests
 * 
 * Tests for user registration and login flows,
 * including validation and error handling.
 * 
 * Note: process.env.JWT_SECRET is set in tests/setup.js.
 */

import { jest } from '@jest/globals';

// Mock bcrypt to avoid real hashing overhead in tests
const mockBcrypt = {
  hash: jest.fn().mockResolvedValue('$2b$10$hashedpassword'),
  compare: jest.fn(),
};
jest.unstable_mockModule('bcrypt', () => ({
  default: mockBcrypt,
}));

// Mock the database module before imports
const mockQuery = jest.fn();
jest.unstable_mockModule('../src/config/db.js', () => ({
  query: mockQuery,
  getClient: jest.fn(),
  default: { on: jest.fn() },
}));

// Dynamic imports after mocking
const { default: app } = await import('../src/app.js');
const { default: request } = await import('supertest');

describe('Auth API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================================
  // POST /api/auth/register
  // ============================================================

  describe('POST /api/auth/register', () => {
    it('should return 400 if name is missing', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@test.com', password: 'password123' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Validation failed.');
    });

    it('should return 400 if email is invalid', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test User', email: 'not-an-email', password: 'password123' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.details).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'email' }),
        ])
      );
    });

    it('should return 400 if password is too short', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', email: 'test@test.com', password: '123' });

      expect(res.status).toBe(400);
      expect(res.body.details).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'password' }),
        ])
      );
    });

    it('should return 409 if email already exists', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'existing-id' }] });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'existing@test.com',
          password: 'password123',
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe('Email already registered.');
    });

    it('should return 201 with user and token on successful registration', async () => {
      // Mock: no existing user
      mockQuery.mockResolvedValueOnce({ rows: [] });
      // Mock: insert user
      mockQuery.mockResolvedValueOnce({
        rows: [{
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'Test User',
          email: 'test@test.com',
          role: 'VIEWER',
          status: 'ACTIVE',
          created_at: new Date().toISOString(),
        }],
      });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'test@test.com',
          password: 'password123',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toBeDefined();
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.email).toBe('test@test.com');
    });
  });

  // ============================================================
  // POST /api/auth/login
  // ============================================================

  describe('POST /api/auth/login', () => {
    it('should return 400 if email is missing', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ password: 'password123' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should return 401 if user not found', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'noone@test.com', password: 'password123' });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid credentials.');
    });

    it('should return 200 on successful login', async () => {
      mockQuery.mockResolvedValueOnce({
        rows: [{
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'Test User',
          email: 'test@test.com',
          password_hash: '$2b$10$hashedpassword',
          role: 'ADMIN',
          status: 'ACTIVE',
        }],
      });
      mockBcrypt.compare.mockResolvedValueOnce(true);

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@test.com', password: 'password123' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
    });

    it('should return 401 on wrong password', async () => {
      mockQuery.mockResolvedValueOnce({
        rows: [{
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'Test User',
          email: 'test@test.com',
          password_hash: '$2b$10$hashedpassword',
          role: 'ADMIN',
          status: 'ACTIVE',
        }],
      });
      mockBcrypt.compare.mockResolvedValueOnce(false);

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@test.com', password: 'wrongpassword' });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid credentials.');
    });

    it('should return 403 for inactive user', async () => {
      mockQuery.mockResolvedValueOnce({
        rows: [{
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'Test User',
          email: 'test@test.com',
          password_hash: '$2b$10$hashedpassword',
          role: 'ADMIN',
          status: 'INACTIVE',
        }],
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@test.com', password: 'password123' });

      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Account deactivated.');
    });
  });

  // ============================================================
  // Miscellaneous
  // ============================================================

  describe('Error handling', () => {
    it('should return 404 for unknown routes', async () => {
      const res = await request(app).get('/api/nonexistent');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Route not found.');
    });
  });

  describe('Health check', () => {
    it('should return 200 on /api/health', async () => {
      const res = await request(app).get('/api/health');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('running');
    });
  });
});
