/**
 * RBAC Middleware Tests
 * 
 * Tests role-based access control enforcement.
 * 
 * Note: process.env.JWT_SECRET is set in tests/setup.js.
 */

import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';

// Mock bcrypt
jest.unstable_mockModule('bcrypt', () => ({
  default: {
    hash: jest.fn().mockResolvedValue('$2b$10$hashedpassword'),
    compare: jest.fn(),
  },
}));

// Mock the database module
const mockQuery = jest.fn();
jest.unstable_mockModule('../src/config/db.js', () => ({
  query: mockQuery,
  getClient: jest.fn(),
  default: { on: jest.fn() },
}));

const { default: app } = await import('../src/app.js');
const { default: request } = await import('supertest');

function makeToken(userId, role) {
  return jwt.sign({ id: userId, role }, process.env.JWT_SECRET, { expiresIn: '1h' });
}

// Standard UUIDs that pass express-validator isUUID()
const adminUser = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Admin',
  email: 'admin@test.com',
  role: 'ADMIN',
  status: 'ACTIVE',
};

const analystUser = {
  id: '550e8400-e29b-41d4-a716-446655440001',
  name: 'Analyst',
  email: 'analyst@test.com',
  role: 'ANALYST',
  status: 'ACTIVE',
};

const viewerUser = {
  id: '550e8400-e29b-41d4-a716-446655440002',
  name: 'Viewer',
  email: 'viewer@test.com',
  role: 'VIEWER',
  status: 'ACTIVE',
};

const RECORD_ID = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';

describe('RBAC Access Control', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================================
  // Viewer Restrictions
  // ============================================================

  describe('Viewer role restrictions', () => {
    it('should deny Viewer access to GET /api/records', async () => {
      const token = makeToken(viewerUser.id, 'VIEWER');
      mockQuery.mockResolvedValueOnce({ rows: [viewerUser] });

      const res = await request(app)
        .get('/api/records')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Insufficient permissions.');
    });

    it('should deny Viewer access to POST /api/records', async () => {
      const token = makeToken(viewerUser.id, 'VIEWER');
      mockQuery.mockResolvedValueOnce({ rows: [viewerUser] });

      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${token}`)
        .send({ amount: 100, type: 'INCOME', category: 'Test', date: '2025-01-01' });

      expect(res.status).toBe(403);
    });

    it('should deny Viewer access to GET /api/users', async () => {
      const token = makeToken(viewerUser.id, 'VIEWER');
      mockQuery.mockResolvedValueOnce({ rows: [viewerUser] });

      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
    });

    it('should allow Viewer access to dashboard summary', async () => {
      const token = makeToken(viewerUser.id, 'VIEWER');
      mockQuery.mockResolvedValueOnce({ rows: [viewerUser] });
      mockQuery.mockResolvedValueOnce({
        rows: [{ total_income: '100', total_expenses: '50', net_balance: '50', total_records: '2' }],
      });

      const res = await request(app)
        .get('/api/dashboard/summary')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalIncome).toBe(100);
    });

    it('should allow Viewer access to dashboard categories', async () => {
      const token = makeToken(viewerUser.id, 'VIEWER');
      mockQuery.mockResolvedValueOnce({ rows: [viewerUser] });
      mockQuery.mockResolvedValueOnce({
        rows: [
          { category: 'Salary', type: 'INCOME', total: '5000', count: '1' },
          { category: 'Rent', type: 'EXPENSE', total: '2000', count: '1' },
        ],
      });

      const res = await request(app)
        .get('/api/dashboard/categories')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
    });
  });

  // ============================================================
  // Analyst Restrictions
  // ============================================================

  describe('Analyst role restrictions', () => {
    it('should allow Analyst access to GET /api/records', async () => {
      const token = makeToken(analystUser.id, 'ANALYST');
      mockQuery.mockResolvedValueOnce({ rows: [analystUser] });
      mockQuery.mockResolvedValueOnce({ rows: [{ count: '0' }] });
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .get('/api/records')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
    });

    it('should deny Analyst access to POST /api/records', async () => {
      const token = makeToken(analystUser.id, 'ANALYST');
      mockQuery.mockResolvedValueOnce({ rows: [analystUser] });

      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${token}`)
        .send({ amount: 100, type: 'INCOME', category: 'Test', date: '2025-01-01' });

      expect(res.status).toBe(403);
    });

    it('should deny Analyst access to DELETE /api/records/:id', async () => {
      const token = makeToken(analystUser.id, 'ANALYST');
      mockQuery.mockResolvedValueOnce({ rows: [analystUser] });

      const res = await request(app)
        .delete(`/api/records/${RECORD_ID}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
    });

    it('should deny Analyst access to user management', async () => {
      const token = makeToken(analystUser.id, 'ANALYST');
      mockQuery.mockResolvedValueOnce({ rows: [analystUser] });

      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
    });
  });

  // ============================================================
  // Admin Access
  // ============================================================

  describe('Admin role access', () => {
    it('should allow Admin access to GET /api/users', async () => {
      const token = makeToken(adminUser.id, 'ADMIN');
      mockQuery.mockResolvedValueOnce({ rows: [adminUser] });
      mockQuery.mockResolvedValueOnce({ rows: [{ count: '1' }] });
      mockQuery.mockResolvedValueOnce({ rows: [adminUser] });

      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should allow Admin access to POST /api/records', async () => {
      const token = makeToken(adminUser.id, 'ADMIN');
      mockQuery.mockResolvedValueOnce({ rows: [adminUser] });
      mockQuery.mockResolvedValueOnce({
        rows: [{
          id: RECORD_ID,
          amount: 5000,
          type: 'INCOME',
          category: 'Salary',
          date: '2025-01-15',
          notes: 'Test',
          created_by: adminUser.id,
          created_at: new Date().toISOString(),
        }],
      });

      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: 5000,
          type: 'INCOME',
          category: 'Salary',
          date: '2025-01-15',
          notes: 'Test',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });

    it('should allow Admin to soft delete a record', async () => {
      const token = makeToken(adminUser.id, 'ADMIN');
      mockQuery.mockResolvedValueOnce({ rows: [adminUser] });
      mockQuery.mockResolvedValueOnce({ rows: [{ id: RECORD_ID }] });

      const res = await request(app)
        .delete(`/api/records/${RECORD_ID}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('soft delete');
    });
  });

  // ============================================================
  // Unauthenticated Access
  // ============================================================

  describe('Unauthenticated requests', () => {
    it('should deny access without a token', async () => {
      const res = await request(app).get('/api/records');

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Access denied. No token provided.');
    });

    it('should deny access with an invalid token', async () => {
      const res = await request(app)
        .get('/api/records')
        .set('Authorization', 'Bearer invalid.token.here');

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid token.');
    });
  });

  // ============================================================
  // Inactive User — tested via dashboard (no RBAC gate before auth)
  // ============================================================

  describe('Inactive user', () => {
    it('should deny access for inactive users', async () => {
      const inactiveUser = { ...viewerUser, status: 'INACTIVE' };
      const token = makeToken(inactiveUser.id, 'VIEWER');
      mockQuery.mockResolvedValueOnce({ rows: [inactiveUser] });

      // Use a non-dashboard endpoint that doesn't have extra RBAC
      // Dashboard routes only have authenticate middleware
      const res = await request(app)
        .get('/api/dashboard/summary')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Account deactivated.');
    });
  });
});
