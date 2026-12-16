import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import pool from '../config/db';
import { createCourseSchema, updateCourseSchema } from '../validators/course.validator';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

export const createCourse = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { code, name, credits, faculty, department, semester } = createCourseSchema.parse(req.body);
  const { rows } = await pool.query(
    `INSERT INTO courses (code, name, credits, faculty_id, department, semester)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [code, name, credits, faculty || null, department, semester]
  );
  res.status(201).json(rows[0]);
});

export const getCourses = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT c.*, u.name AS faculty_name, u.email AS faculty_email
     FROM courses c LEFT JOIN users u ON u.id = c.faculty_id
     ORDER BY c.created_at DESC`
  );
  res.json(rows.map((r) => ({
    id: r.id, code: r.code, name: r.name, credits: r.credits,
    faculty_id: r.faculty_id, department: r.department, semester: r.semester,
    created_at: r.created_at, updated_at: r.updated_at,
    faculty: r.faculty_id ? { id: r.faculty_id, name: r.faculty_name, email: r.faculty_email } : null,
  })));
});

export const getFacultyCourses = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT c.*, COUNT(DISTINCT s.id)::int AS student_count
     FROM courses c
     LEFT JOIN students s ON s.department = c.department
     WHERE c.faculty_id=$1
     GROUP BY c.id
     ORDER BY c.created_at DESC`,
    [req.user.id]
  );
  res.json(rows);
});

export const getCourse = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT c.*, u.name AS faculty_name, u.email AS faculty_email
     FROM courses c LEFT JOIN users u ON u.id = c.faculty_id
     WHERE c.id=$1`,
    [req.params.id]
  );
  if (!rows[0]) throw new AppError('Course not found', 404);
  const r = rows[0];
  res.json({
    id: r.id, code: r.code, name: r.name, credits: r.credits,
    faculty_id: r.faculty_id, department: r.department, semester: r.semester,
    created_at: r.created_at, updated_at: r.updated_at,
    faculty: r.faculty_id ? { id: r.faculty_id, name: r.faculty_name, email: r.faculty_email } : null,
  });
});

export const updateCourse = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { code, name, credits, faculty, department, semester } = updateCourseSchema.parse(req.body);
  const { rows } = await pool.query(
    `UPDATE courses SET
       code=COALESCE($1,code), name=COALESCE($2,name), credits=COALESCE($3,credits),
       faculty_id=COALESCE($4,faculty_id), department=COALESCE($5,department), semester=COALESCE($6,semester)
     WHERE id=$7 RETURNING *`,
    [code ?? null, name ?? null, credits ?? null, faculty ?? null, department ?? null, semester ?? null, req.params.id]
  );
  if (!rows[0]) throw new AppError('Course not found', 404);
  res.json(rows[0]);
});

export const deleteCourse = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(`DELETE FROM courses WHERE id=$1 RETURNING id`, [req.params.id]);
  if (!rows[0]) throw new AppError('Course not found', 404);
  res.json({ message: 'Course removed' });
});
