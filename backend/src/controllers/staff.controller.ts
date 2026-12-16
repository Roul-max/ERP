import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import pool from '../config/db';
import bcrypt from 'bcryptjs';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { z } from 'zod';

const createStaffSchema = z.object({
  user: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6).optional(),
    role: z.enum(['faculty', 'admin']).default('faculty'),
  }),
  department: z.string().min(2),
  designation: z.string().min(2),
  joiningDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  salary: z.number().positive(),
  phone: z.string().optional(),
});

const updateStaffSchema = createStaffSchema.partial();

export const listStaff = asyncHandler(async (req: AuthRequest, res: Response) => {
  const page  = Math.max(Number(req.query.page  || 1),  1);
  const limit = Math.min(Math.max(Number(req.query.limit || 20), 5), 100);
  const offset = (page - 1) * limit;
  const q          = String(req.query.q          || '').trim();
  const department = String(req.query.department || '').trim();

  const conditions: string[] = [];
  const params: any[] = [];
  let i = 1;
  if (department) { conditions.push(`st.department=$${i++}`); params.push(department); }
  if (q)          { conditions.push(`(u.name ILIKE $${i++} OR u.email ILIKE $${i++})`); params.push(`%${q}%`, `%${q}%`); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRes = await pool.query(
    `SELECT COUNT(*) FROM staff st JOIN users u ON u.id=st.user_id ${where}`, params
  );
  const total = parseInt(countRes.rows[0].count);

  params.push(limit, offset);
  const { rows } = await pool.query(
    `SELECT st.id, st.user_id, st.department, st.designation, st.joining_date,
            st.salary, st.phone, st.created_at, st.updated_at,
            u.name AS user_name, u.email AS user_email, u.role AS user_role, u.is_active
     FROM staff st JOIN users u ON u.id=st.user_id
     ${where} ORDER BY st.created_at DESC LIMIT $${i++} OFFSET $${i++}`,
    params
  );

  res.json({
    page, pages: Math.max(1, Math.ceil(total / limit)), total,
    staff: rows.map((r) => ({
      id: r.id, user_id: r.user_id, department: r.department, designation: r.designation,
      joining_date: r.joining_date, salary: r.salary, phone: r.phone,
      created_at: r.created_at, updated_at: r.updated_at,
      user: { id: r.user_id, name: r.user_name, email: r.user_email, role: r.user_role, isActive: r.is_active },
    })),
  });
});

export const createStaff = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { user: up, department, designation, joiningDate, salary, phone } = createStaffSchema.parse(req.body);
  const email = up.email.trim().toLowerCase();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let { rows: userRows } = await client.query(`SELECT id FROM users WHERE email=$1`, [email]);
    let userId: string;
    if (!userRows[0]) {
      if (!up.password) throw new AppError('Password is required for new staff user', 400);
      const hash = await bcrypt.hash(up.password, 10);
      const ins = await client.query(
        `INSERT INTO users (name,email,password,role,is_active) VALUES ($1,$2,$3,$4,TRUE) RETURNING id`,
        [up.name.trim(), email, hash, up.role]
      );
      userId = ins.rows[0].id;
    } else {
      userId = userRows[0].id;
      await client.query(`UPDATE users SET name=$1, role=$2 WHERE id=$3`, [up.name.trim(), up.role, userId]);
    }
    const { rows } = await client.query(
      `INSERT INTO staff (user_id,department,designation,joining_date,salary,phone)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [userId, department, designation, joiningDate, salary, phone || null]
    );
    await client.query('COMMIT');
    res.status(201).json({ ...rows[0], user: { id: userId, name: up.name, email, role: up.role } });
  } catch (err: any) {
    await client.query('ROLLBACK');
    if (err.code === '23505') throw new AppError('Staff entry already exists', 409);
    throw err;
  } finally {
    client.release();
  }
});

export const updateStaff = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { user: up, department, designation, joiningDate, salary, phone } = updateStaffSchema.parse(req.body);
  const { rows } = await pool.query(
    `UPDATE staff SET
       department=COALESCE($1,department), designation=COALESCE($2,designation),
       joining_date=COALESCE($3,joining_date), salary=COALESCE($4,salary), phone=COALESCE($5,phone)
     WHERE id=$6 RETURNING *`,
    [department ?? null, designation ?? null, joiningDate ?? null, salary ?? null, phone ?? null, req.params.id]
  );
  if (!rows[0]) throw new AppError('Staff not found', 404);
  if (up) {
    await pool.query(
      `UPDATE users SET name=COALESCE($1,name), email=COALESCE($2,email), role=COALESCE($3,role) WHERE id=$4`,
      [up.name ?? null, up.email ?? null, up.role ?? null, rows[0].user_id]
    );
  }
  res.json(rows[0]);
});

export const deleteStaff = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(`DELETE FROM staff WHERE id=$1 RETURNING id`, [req.params.id]);
  if (!rows[0]) throw new AppError('Staff not found', 404);
  res.json({ success: true });
});

export const payrollSummary = asyncHandler(async (req: AuthRequest, res: Response) => {
  const month = String(req.query.month || '');
  if (!/^\d{4}-\d{2}$/.test(month)) throw new AppError('month must be in YYYY-MM format', 400);

  const { rows } = await pool.query(`SELECT department, salary FROM staff`);
  const totalAnnual = rows.reduce((s, r) => s + Number(r.salary), 0);

  const byDept = new Map<string, { department: string; staffCount: number; annual: number }>();
  for (const r of rows) {
    const d = r.department || 'Unknown';
    const cur = byDept.get(d) || { department: d, staffCount: 0, annual: 0 };
    cur.staffCount += 1;
    cur.annual += Number(r.salary);
    byDept.set(d, cur);
  }

  res.json({
    month,
    staffCount: rows.length,
    total: { annual: totalAnnual, monthly: Math.round((totalAnnual / 12) * 100) / 100 },
    byDepartment: [...byDept.values()]
      .map((d) => ({ ...d, monthly: Math.round((d.annual / 12) * 100) / 100 }))
      .sort((a, b) => b.annual - a.annual),
  });
});
