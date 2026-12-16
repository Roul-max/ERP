import pool from '../config/db';

const calculateGrade = (percentage: number) => {
  if (percentage >= 90) return 'A+';
  if (percentage >= 85) return 'A';
  if (percentage >= 80) return 'A-';
  if (percentage >= 75) return 'B+';
  if (percentage >= 70) return 'B';
  if (percentage >= 65) return 'C+';
  if (percentage >= 60) return 'C';
  if (percentage >= 50) return 'D';
  return 'F';
};

export const createExam = async (data: any) => {
  const { rows } = await pool.query(
    `INSERT INTO exams (course_id, name, date, total_marks)
     VALUES ($1,$2,$3,$4) RETURNING *`,
    [data.course || data.courseId, data.name, data.date, data.totalMarks]
  );
  return rows[0];
};

export const getExamsByFaculty = async (facultyId: string, role?: string) => {
  const isAdmin = role === 'admin';
  const { rows } = await pool.query(
    `SELECT e.*, c.name AS course_name, c.code AS course_code,
            COUNT(r.id)::int AS result_count
     FROM exams e
     LEFT JOIN courses c ON c.id = e.course_id
     LEFT JOIN results r ON r.exam_id = e.id
     ${isAdmin ? '' : 'WHERE c.faculty_id = $1'}
     GROUP BY e.id, c.name, c.code
     ORDER BY e.date DESC`,
    isAdmin ? [] : [facultyId]
  );
  return rows.map((r) => ({
    ...r,
    course: { id: r.course_id, name: r.course_name, code: r.course_code },
    resultCount: r.result_count,
  }));
};

export const addResult = async (data: any) => {
  const { rows: examRows } = await pool.query(`SELECT total_marks FROM exams WHERE id=$1`, [data.exam]);
  if (!examRows[0]) throw new Error('Exam not found');

  const percentage = (data.marksObtained / examRows[0].total_marks) * 100;
  const grade = calculateGrade(percentage);

  const { rows } = await pool.query(
    `INSERT INTO results (exam_id, student_id, marks_obtained, grade)
     VALUES ($1,$2,$3,$4)
     ON CONFLICT (exam_id, student_id)
     DO UPDATE SET marks_obtained=$3, grade=$4
     RETURNING *`,
    [data.exam, data.student, data.marksObtained, grade]
  );
  return rows[0];
};

export const getStudentResults = async (userId: string) => {
  const { rows: studentRows } = await pool.query(`SELECT id FROM students WHERE user_id=$1`, [userId]);
  if (!studentRows[0]) throw new Error('Student not found');

  const { rows } = await pool.query(
    `SELECT r.*, e.name AS exam_name, e.date AS exam_date, e.total_marks,
            c.name AS course_name, c.code AS course_code
     FROM results r
     JOIN exams e ON e.id = r.exam_id
     JOIN courses c ON c.id = e.course_id
     WHERE r.student_id = $1
     ORDER BY e.date DESC`,
    [studentRows[0].id]
  );
  return rows.map((r) => ({
    id: r.id, exam_id: r.exam_id, student_id: r.student_id,
    marks_obtained: r.marks_obtained, grade: r.grade,
    created_at: r.created_at, updated_at: r.updated_at,
    exam: {
      id: r.exam_id, name: r.exam_name, date: r.exam_date, totalMarks: r.total_marks,
      course: { name: r.course_name, code: r.course_code },
    },
  }));
};

export const getExamResults = async (examId: string) => {
  const { rows } = await pool.query(
    `SELECT r.*, u.name AS student_name, u.email AS student_email, s.roll_number
     FROM results r
     JOIN students s ON s.id = r.student_id
     JOIN users u ON u.id = s.user_id
     WHERE r.exam_id = $1
     ORDER BY r.marks_obtained DESC`,
    [examId]
  );
  return rows.map((r) => ({
    id: r.id, exam_id: r.exam_id, student_id: r.student_id,
    marks_obtained: r.marks_obtained, grade: r.grade,
    created_at: r.created_at, updated_at: r.updated_at,
    student: { id: r.student_id, roll_number: r.roll_number, user: { name: r.student_name, email: r.student_email } },
  }));
};
