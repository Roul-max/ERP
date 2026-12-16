import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import pool from '../config/db';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { z } from 'zod';

const markAttendanceSchema = z.object({
  courseId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD'),
  records: z.array(z.object({
    student: z.string().uuid(),
    status: z.enum(['Present', 'Absent', 'Late']),
  })).min(1),
});

export const markAttendance = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { courseId, date, records } = markAttendanceSchema.parse(req.body);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: sessionRows } = await client.query(
      `INSERT INTO attendance_sessions (course_id, date)
       VALUES ($1,$2)
       ON CONFLICT (course_id, date) DO UPDATE SET updated_at=NOW()
       RETURNING id`,
      [courseId, date]
    );
    const sessionId = sessionRows[0].id;
    for (const rec of records) {
      await client.query(
        `INSERT INTO attendance_records (session_id, student_id, status)
         VALUES ($1,$2,$3)
         ON CONFLICT (session_id, student_id) DO UPDATE SET status=$3`,
        [sessionId, rec.student, rec.status]
      );
    }
    await client.query('COMMIT');
    res.status(201).json({ id: sessionId, courseId, date, records });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

export const getStudentAttendance = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { rows: studentRows } = await pool.query(
    `SELECT id FROM students WHERE user_id=$1`, [req.user.id]
  );
  if (!studentRows[0]) throw new AppError('Student profile not found', 404);

  const { rows } = await pool.query(
    `SELECT s.date, c.id AS course_id, c.name AS course_name, c.code AS course_code, ar.status
     FROM attendance_records ar
     JOIN attendance_sessions s ON s.id = ar.session_id
     JOIN courses c ON c.id = s.course_id
     WHERE ar.student_id = $1
     ORDER BY s.date DESC`,
    [studentRows[0].id]
  );
  res.json(rows.map((r) => ({
    date: r.date,
    course: { id: r.course_id, name: r.course_name, code: r.course_code },
    status: r.status,
  })));
});
