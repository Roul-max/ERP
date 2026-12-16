import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';
import pool from '../src/config/db';

jest.mock('../src/config/db');
jest.mock('../src/middleware/rateLimiter', () => ({
  limiter: (_req: any, _res: any, next: any) => next(),
}));
jest.mock('../src/middleware/audit.middleware', () => ({
  auditLog: (_req: any, _res: any, next: any) => next(),
}));

const mockQuery = pool.query as jest.Mock;

const adminToken = jwt.sign(
  { id: 'u1', name: 'Admin', email: 'admin@test.com', role: 'admin' },
  process.env.JWT_SECRET || 'test-secret'
);

const emptyResult = { rows: [] };
const countResult = (c: number) => ({ rows: [{ c }] });

describe('GET /api/v1/analytics/overview', () => {
  beforeEach(() => {
    // 13 parallel queries in getOverview
    mockQuery
      .mockResolvedValueOnce(countResult(55))   // users
      .mockResolvedValueOnce(countResult(48))   // students
      .mockResolvedValueOnce(countResult(8))    // courses
      .mockResolvedValueOnce(emptyResult)       // fees by status
      .mockResolvedValueOnce(emptyResult)       // students by dept
      .mockResolvedValueOnce(emptyResult)       // students by batch
      .mockResolvedValueOnce(emptyResult)       // paidByMonth
      .mockResolvedValueOnce(emptyResult)       // pendingByMonth
      .mockResolvedValueOnce(emptyResult)       // feesByType
      .mockResolvedValueOnce(emptyResult)       // signupsByDay
      .mockResolvedValueOnce(countResult(0))    // unread notifications
      .mockResolvedValueOnce(emptyResult)       // attendanceByDay
      .mockResolvedValueOnce(emptyResult);      // performanceByExam
  });

  it('returns 200 with expected top-level shape', async () => {
    const res = await request(app)
      .get('/api/v1/analytics/overview')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('totals');
    expect(res.body).toHaveProperty('fees');
    expect(res.body).toHaveProperty('paidByMonth');
    expect(res.body).toHaveProperty('pendingByMonth');
    expect(res.body).toHaveProperty('feesByType');
    expect(res.body).toHaveProperty('attendanceByDay');
    expect(res.body).toHaveProperty('performanceByExam');
  });

  it('returns correct totals from mocked DB', async () => {
    const res = await request(app)
      .get('/api/v1/analytics/overview')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.totals.users).toBe(55);
    expect(res.body.totals.students).toBe(48);
    expect(res.body.totals.courses).toBe(8);
    expect(res.body.totals.unreadNotifications).toBe(0);
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/analytics/overview');
    expect(res.status).toBe(401);
  });
});
