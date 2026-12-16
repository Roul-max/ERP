import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import pool from '../config/db';

export const listAuditLogs = async (req: AuthRequest, res: Response) => {
  try {
    const page  = Math.max(Number(req.query.page  || 1), 1);
    const limit = Math.min(Math.max(Number(req.query.limit || 20), 5), 100);
    const offset = (page - 1) * limit;
    const table  = String(req.query.table  || '').trim();
    const action = String(req.query.action || '').trim();

    const conditions: string[] = [];
    const params: any[] = [];
    let i = 1;
    if (table)  { conditions.push(`a.table_name=$${i++}`);  params.push(table); }
    if (action) { conditions.push(`a.action=$${i++}`);      params.push(action); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRes = await pool.query(`SELECT COUNT(*) FROM audit_logs a ${where}`, params);
    const total = parseInt(countRes.rows[0].count);

    params.push(limit, offset);
    const { rows } = await pool.query(
      `SELECT a.*, u.name AS user_name, u.email AS user_email, u.role AS user_role
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ${where}
       ORDER BY a.created_at DESC
       LIMIT $${i++} OFFSET $${i++}`,
      params
    );

    res.json({
      page, pages: Math.max(1, Math.ceil(total / limit)), total,
      logs: rows.map(r => ({
        ...r,
        user: r.user_id ? { id: r.user_id, name: r.user_name, email: r.user_email, role: r.user_role } : null,
      })),
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
