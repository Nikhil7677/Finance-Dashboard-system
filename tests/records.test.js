/**
 * Records API Tests
 * 
 * Tests for financial records CRUD operations,
 * including filtering, validation, and soft delete.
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

const adminUser = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Admin',
  email: 'admin@test.com',
  role: 'ADMIN',
  status: 'ACTIVE',
};

// Valid v4 UUIDs for record IDs
const RECORD_ID_1 = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';
const RECORD_ID_2 = '6ba7b811-9dad-11d1-80b4-00c04fd430c8';
const RECORD_ID_MISSING = '6ba7b812-9dad-11d1-80b4-00c04fd430c8';

function makeToken(userId, role) {
  return jwt.sign({ id: userId, role }, process.env.JWT_SECRET, { expiresIn: '1h' });
}

describe('Records API', () => {
  let adminToken;

  beforeAll(() => {
    adminToken = makeToken(adminUser.id, 'ADMIN');
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  function mockAuth() {
    mockQuery.mockResolvedValueOnce({ rows: [adminUser] });
  }

  // ============================================================
  // POST /api/records — Validation
  // ============================================================

  describe('POST /api/records — Validation', () => {
    it('should return 400 if amount is missing', async () => {
      mockAuth();
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ type: 'INCOME', category: 'Test', date: '2025-01-01' });

      expect(res.status).toBe(400);
      expect(res.body.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'amount' })]),
      );
    });

    it('should return 400 if amount is negative', async () => {
      mockAuth();
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ amount: -100, type: 'INCOME', category: 'Test', date: '2025-01-01' });

      expect(res.status).toBe(400);
    });

    it('should return 400 if type is invalid', async () => {
      mockAuth();
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ amount: 100, type: 'INVALID', category: 'Test', date: '2025-01-01' });

      expect(res.status).toBe(400);
      expect(res.body.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'type' })]),
      );
    });

    it('should return 400 if date is invalid format', async () => {
      mockAuth();
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ amount: 100, type: 'INCOME', category: 'Test', date: 'not-a-date' });

      expect(res.status).toBe(400);
    });

    it('should return 400 if category is missing', async () => {
      mockAuth();
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ amount: 100, type: 'INCOME', date: '2025-01-01' });

      expect(res.status).toBe(400);
      expect(res.body.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'category' })]),
      );
    });
  });

  // ============================================================
  // POST /api/records — Success
  // ============================================================

  describe('POST /api/records — Success', () => {
    it('should create a record with valid data', async () => {
      mockAuth();
      mockQuery.mockResolvedValueOnce({
        rows: [{
          id: RECORD_ID_1, amount: 5000.00, type: 'INCOME', category: 'Salary',
          date: '2025-01-15', notes: 'Monthly salary', created_by: adminUser.id,
          created_at: new Date().toISOString(),
        }],
      });

      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ amount: 5000.00, type: 'INCOME', category: 'Salary', date: '2025-01-15', notes: 'Monthly salary' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.amount).toBe(5000.00);
    });

    it('should create a record without optional notes', async () => {
      mockAuth();
      mockQuery.mockResolvedValueOnce({
        rows: [{
          id: RECORD_ID_2, amount: 200.00, type: 'EXPENSE', category: 'Food',
          date: '2025-02-01', notes: null, created_by: adminUser.id,
          created_at: new Date().toISOString(),
        }],
      });

      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ amount: 200.00, type: 'EXPENSE', category: 'Food', date: '2025-02-01' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });
  });

  // ============================================================
  // GET /api/records — List
  // ============================================================

  describe('GET /api/records — List', () => {
    it('should return paginated records', async () => {
      mockAuth();
      mockQuery.mockResolvedValueOnce({ rows: [{ count: '2' }] });
      mockQuery.mockResolvedValueOnce({
        rows: [
          { id: RECORD_ID_1, amount: 5000, type: 'INCOME', category: 'Salary', date: '2025-01-15' },
          { id: RECORD_ID_2, amount: 2000, type: 'EXPENSE', category: 'Rent', date: '2025-01-01' },
        ],
      });

      const res = await request(app)
        .get('/api/records?page=1&limit=10')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.pagination.total).toBe(2);
      expect(res.body.pagination.page).toBe(1);
    });

    it('should return empty list when no records', async () => {
      mockAuth();
      mockQuery.mockResolvedValueOnce({ rows: [{ count: '0' }] });
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .get('/api/records')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(0);
      expect(res.body.pagination.total).toBe(0);
    });
  });

  // ============================================================
  // GET /api/records/:id — Single Record
  // ============================================================

  describe('GET /api/records/:id', () => {
    it('should return 404 for non-existent record', async () => {
      mockAuth();
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .get(`/api/records/${RECORD_ID_MISSING}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Record not found.');
    });

    it('should return 400 for invalid UUID format', async () => {
      mockAuth();

      const res = await request(app)
        .get('/api/records/not-a-uuid')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Validation failed.');
    });
  });

  // ============================================================
  // PUT /api/records/:id — Update
  // ============================================================

  describe('PUT /api/records/:id', () => {
    it('should return 404 for non-existent record', async () => {
      mockAuth();
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .put(`/api/records/${RECORD_ID_MISSING}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ amount: 9999 });

      expect(res.status).toBe(404);
    });

    it('should update a record successfully', async () => {
      mockAuth();
      mockQuery.mockResolvedValueOnce({ rows: [{ id: RECORD_ID_1 }] });
      mockQuery.mockResolvedValueOnce({
        rows: [{
          id: RECORD_ID_1, amount: 9999, type: 'INCOME', category: 'Salary',
          date: '2025-01-15', notes: null, created_by: adminUser.id,
          created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
        }],
      });

      const res = await request(app)
        .put(`/api/records/${RECORD_ID_1}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ amount: 9999 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.amount).toBe(9999);
    });
  });

  // ============================================================
  // DELETE /api/records/:id — Soft Delete
  // ============================================================

  describe('DELETE /api/records/:id', () => {
    it('should soft delete a record', async () => {
      mockAuth();
      mockQuery.mockResolvedValueOnce({ rows: [{ id: RECORD_ID_1 }] });

      const res = await request(app)
        .delete(`/api/records/${RECORD_ID_1}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('soft delete');
    });

    it('should return 404 for already deleted record', async () => {
      mockAuth();
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .delete(`/api/records/${RECORD_ID_MISSING}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });
  });
});
