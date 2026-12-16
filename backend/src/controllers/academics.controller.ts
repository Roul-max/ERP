import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import pool from '../config/db';

export const listBatches = async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(Number(req.query.page || 1), 1);
    const limit = Math.min(Math.max(Number(req.query.limit || 20), 5), 100);
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: any[] = [];
    let i = 1;
    if (req.query.department) { conditions.push(`department=$${i++}`); params.push(req.query.department); }
    if (req.query.year) { conditions.push(`year=$${i++}`); params.push(Number(req.query.year)); }
    if (req.query.isActive !== undefined) { conditions.push(`is_active=$${i++}`); params.push(req.query.isActive === 'true'); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRes = await pool.query(`SELECT COUNT(*) FROM batches ${where}`, params);
    const total = parseInt(countRes.rows[0].count);

    params.push(limit, offset);
    const { rows } = await pool.query(
      `SELECT * FROM batches ${where} ORDER BY year DESC, department, name LIMIT $${i++} OFFSET $${i++}`,
      params
    );
    res.json({ page, pages: Math.max(1, Math.ceil(total / limit)), total, batches: rows });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const createBatch = async (req: AuthRequest, res: Response) => {
  try {
    const { year, department, name, sections, isActive } = req.body || {};
    if (!year) return res.status(400).json({ message: 'Year is required' });
    if (!department) return res.status(400).json({ message: 'Department is required' });
    if (!name) return res.status(400).json({ message: 'Batch name is required' });

    const { rows } = await pool.query(
      `INSERT INTO batches (year, department, name, sections, is_active, created_by)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [Number(year), department.trim(), name.trim(),
       Array.isArray(sections) ? sections.map(String) : [],
       typeof isActive === 'boolean' ? isActive : true,
       req.user?.id || null]
    );
    res.status(201).json(rows[0]);
  } catch (error: any) {
    res.status(400).json({ message: error.code === '23505' ? 'Batch already exists' : error.message });
  }
};

export const updateBatch = async (req: AuthRequest, res: Response) => {
  try {
    const { year, department, name, sections, isActive } = req.body || {};
    const { rows } = await pool.query(
      `UPDATE batches SET
         year=COALESCE($1,year), department=COALESCE($2,department), name=COALESCE($3,name),
         sections=COALESCE($4,sections), is_active=COALESCE($5,is_active)
       WHERE id=$6 RETURNING *`,
      [year ? Number(year) : null, department ?? null, name ?? null,
       sections ? sections.map(String) : null,
       isActive !== undefined ? Boolean(isActive) : null,
       req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ message: 'Batch not found' });
    res.json(rows[0]);
  } catch (error: any) {
    res.status(400).json({ message: error.code === '23505' ? 'Batch already exists' : error.message });
  }
};

export const deleteBatch = async (req: AuthRequest, res: Response) => {
  try {
    const { rows } = await pool.query(`DELETE FROM batches WHERE id=$1 RETURNING id`, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ message: 'Batch not found' });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const batchStats = async (_req: AuthRequest, res: Response) => {
  try {
    const { rows } = await pool.query(
      `SELECT department, batch, COUNT(*)::int AS count
       FROM students GROUP BY department, batch ORDER BY count DESC`
    );
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
