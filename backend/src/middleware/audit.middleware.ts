import { Request, Response, NextFunction } from 'express';
import pool from '../config/db';

const TABLE_MAP: Record<string, string> = {
  '/api/v1/students':      'students',
  '/api/v1/courses':       'courses',
  '/api/v1/staff':         'staff',
  '/api/v1/exams':         'exams',
  '/api/v1/finance':       'fees',
  '/api/v1/library':       'books',
  '/api/v1/hostel':        'hostel_rooms',
  '/api/v1/timetable':     'timetable',
  '/api/v1/academics':     'batches',
  '/api/v1/documents':     'documents',
  '/api/v1/notifications': 'notifications',
  '/api/v1/settings':      'institution_settings',
  '/api/v1/enrollments':   'enrollments',
};

const METHOD_ACTION: Record<string, string> = {
  POST:   'CREATE',
  PUT:    'UPDATE',
  PATCH:  'UPDATE',
  DELETE: 'DELETE',
};

export const auditLog = (req: Request, res: Response, next: NextFunction) => {
  const action = METHOD_ACTION[req.method];
  if (!action) return next();

  const tableName = Object.entries(TABLE_MAP)
    .sort((a, b) => b[0].length - a[0].length)
    .find(([prefix]) => req.originalUrl.startsWith(prefix))?.[1];

  if (!tableName) return next();

  const originalJson = res.json.bind(res) as typeof res.json;
  res.json = function (body: any) {
    if (res.statusCode < 400) {
      const userId   = (req as any).user?.id ?? null;
      const recordId = body?.id ?? req.params?.id ?? null;
      const ip       = req.ip ?? req.socket?.remoteAddress ?? null;
      // For DELETE, body is usually {message:'...'} — store req.params as old_data
      const oldData  = action === 'DELETE' ? JSON.stringify({ id: req.params?.id }) : null;
      const newData  = action !== 'DELETE' && body ? JSON.stringify(body) : null;
      pool.query(
        `INSERT INTO audit_logs (user_id, action, table_name, record_id, old_data, new_data, ip_address)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [userId, action, tableName, recordId, oldData, newData, ip]
      ).catch((err) => console.error('[AUDIT] insert failed:', err.message, { userId, action, tableName, recordId }));
    }
    return originalJson(body);
  };

  next();
};
