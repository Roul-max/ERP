import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import pool from '../config/db';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { z } from 'zod';

const enrollSchema = z.object({
  courseId:  z.string().uuid(),
  studentId: z.string().uuid().optional(),
});

export const enrollStudent = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { courseId, studentId: bodyStudentId } = enrollSchema.parse(req.body);

  let studentId = bodyStudentId;
  if (req.user.role === 'student') {
    const { rows } = await pool.query(`SELECT id FROM students WHERE user_id=$1`, [req.user.id]);
    if (!rows[0]) throw new AppError('Student profile not found', 404);
    studentId = rows[0].id;
  }
  if (!studentId) throw new AppError('studentId is required', 400);

  const { rows } = await pool.query(
    `INSERT INTO enrollments (student_id, course_id) VALUES ($1,$2)
     ON CONFLICT (student_id, course_id) DO NOTHING RETURNING *`,
    [studentId, courseId]
  );
  res.status(201).json(rows[0] || { message: 'Already enrolled' });
});

export const unenrollStudent = asyncHandler(async (req: AuthRequest, res: Response) => {
  await pool.query(
    `DELETE FROM enrollments WHERE student_id=$1 AND course_id=$2`,
    [req.params.studentId, req.params.courseId]
  );
  res.json({ success: true });
});

export const unenrollSelf = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(`SELECT id FROM students WHERE user_id=$1`, [req.user.id]);
  if (!rows[0]) throw new AppError('Student profile not found', 404);
  await pool.query(
    `DELETE FROM enrollments WHERE student_id=$1 AND course_id=$2`,
    [rows[0].id, req.params.courseId]
  );
  res.json({ success: true });
});

export const getCourseEnrollments = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT e.*, s.roll_number, s.department, s.batch, u.name, u.email
     FROM enrollments e
     JOIN students s ON s.id = e.student_id
     JOIN users u ON u.id = s.user_id
     WHERE e.course_id = $1
     ORDER BY u.name`,
    [req.params.courseId]
  );
  res.json(rows.map((r) => ({
    id: r.id,
    enrolled_at: r.enrolled_at,
    student: { id: r.student_id, roll_number: r.roll_number, department: r.department, batch: r.batch, user: { name: r.name, email: r.email } },
  })));
});

export const getMyEnrollments = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { rows: s } = await pool.query(`SELECT id FROM students WHERE user_id=$1`, [req.user.id]);
  if (!s[0]) throw new AppError('Student not found', 404);
  const { rows } = await pool.query(
    `SELECT e.*, c.code, c.name AS course_name, c.credits, c.department, c.semester, u.name AS faculty_name
     FROM enrollments e
     JOIN courses c ON c.id = e.course_id
     LEFT JOIN users u ON u.id = c.faculty_id
     WHERE e.student_id = $1
     ORDER BY c.name`,
    [s[0].id]
  );
  res.json(rows.map((r) => ({
    id: r.id,
    course: { id: r.course_id, code: r.code, name: r.course_name, credits: r.credits, department: r.department, semester: r.semester, faculty_name: r.faculty_name },
  })));
});
