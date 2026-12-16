import request from 'supertest';
import app from '../src/app';
import pool from '../src/config/db';
import bcrypt from 'bcryptjs';

jest.mock('../src/config/db');
jest.mock('../src/middleware/rateLimiter', () => ({
  limiter: (_req: any, _res: any, next: any) => next(),
}));
jest.mock('../src/middleware/audit.middleware', () => ({
  auditLog: (_req: any, _res: any, next: any) => next(),
}));

const mockQuery = pool.query as jest.Mock;

describe('POST /api/v1/auth/login', () => {
  it('returns 401 for invalid credentials', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@test.com', password: 'wrong' });
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/invalid/i);
  });

  it('returns token on valid login', async () => {
    const hash = await bcrypt.hash('password123', 10);
    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 'u1', name: 'Admin', email: 'admin@test.com', role: 'admin', password: hash, avatar: null }],
    });
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@test.com', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.role).toBe('admin');
  });
});

describe('GET /api/v1/auth/me', () => {
  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });
});
