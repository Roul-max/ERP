import pool from '../config/db';

export const getAtRiskStudents = async () => {
  const { rows } = await pool.query(`
    SELECT
      s.id, u.name, s.department, s.batch, s.roll_number,
      ROUND(COALESCE(AVG(CASE WHEN ar.status IN ('Present','Late') THEN 100.0 ELSE 0 END),0),1)::float AS attendance_pct,
      ROUND(COALESCE(AVG(r.marks_obtained::numeric / NULLIF(e.total_marks,0) * 100),0),1)::float AS avg_score
    FROM students s
    JOIN users u ON u.id = s.user_id
    LEFT JOIN enrollments en ON en.student_id = s.id
    LEFT JOIN attendance_sessions sess ON sess.course_id = en.course_id
    LEFT JOIN attendance_records ar ON ar.session_id = sess.id AND ar.student_id = s.id
    LEFT JOIN results r ON r.student_id = s.id
    LEFT JOIN exams e ON e.id = r.exam_id
    GROUP BY s.id, u.name, s.department, s.batch, s.roll_number
    HAVING
      COALESCE(AVG(CASE WHEN ar.status IN ('Present','Late') THEN 100.0 ELSE 0 END),0) < 75
      OR COALESCE(AVG(r.marks_obtained::numeric / NULLIF(e.total_marks,0) * 100),0) < 50
    ORDER BY attendance_pct ASC LIMIT 50
  `);

  return rows.map((r) => {
    const factors: string[] = [];
    if (r.attendance_pct < 75) factors.push(`Low attendance (${r.attendance_pct}%)`);
    if (r.avg_score < 50) factors.push(`Low scores (${r.avg_score}%)`);
    return {
      ...r,
      risk_level: r.attendance_pct < 60 || r.avg_score < 40 ? 'High' : 'Medium',
      risk_factors: factors,
    };
  });
};

export const getFeeDefaultRisk = async () => {
  const { rows } = await pool.query(`
    SELECT
      s.id, u.name, s.roll_number, s.department,
      COUNT(*) FILTER (WHERE f.status='Pending' AND f.due_date < NOW())::int AS overdue_count,
      COALESCE(SUM(f.amount) FILTER (WHERE f.status='Pending'),0)::float AS pending_amount,
      MAX(f.payment_date) AS last_paid_date
    FROM students s
    JOIN users u ON u.id = s.user_id
    JOIN fees f ON f.student_id = s.id
    GROUP BY s.id, u.name, s.roll_number, s.department
    HAVING COUNT(*) FILTER (WHERE f.status='Pending' AND f.due_date < NOW()) > 0
    ORDER BY overdue_count DESC, pending_amount DESC LIMIT 50
  `);
  return rows;
};

export const getFullContext = async () => {
  const [students, fees, courses, attendance, results, staff, hostel, library, atRisk, feeDefaults] = await Promise.all([
    pool.query(`SELECT department, COUNT(*)::int AS total FROM students GROUP BY department`),
    pool.query(`SELECT status, COUNT(*)::int AS count, ROUND(SUM(amount))::float AS total FROM fees GROUP BY status`),
    pool.query(`SELECT c.name, c.department, c.semester, COUNT(e.id)::int AS enrolled FROM courses c LEFT JOIN enrollments e ON e.course_id = c.id GROUP BY c.id ORDER BY c.department`),
    pool.query(`SELECT s.department, ROUND(AVG(CASE WHEN ar.status IN ('Present','Late') THEN 100.0 ELSE 0 END),1)::float AS avg_attendance FROM attendance_records ar JOIN attendance_sessions sess ON sess.id = ar.session_id JOIN courses c ON c.id = sess.course_id JOIN students s ON s.id = ar.student_id GROUP BY s.department`),
    pool.query(`SELECT s.department, ROUND(AVG(r.marks_obtained::numeric / NULLIF(ex.total_marks,0) * 100),1)::float AS avg_score FROM results r JOIN students s ON s.id = r.student_id JOIN exams ex ON ex.id = r.exam_id GROUP BY s.department`),
    pool.query(`SELECT department, COUNT(*)::int AS count, ROUND(SUM(salary))::float AS total_salary FROM staff GROUP BY department`),
    pool.query(`SELECT type, SUM(capacity)::int AS capacity, SUM(occupied)::int AS occupied, SUM(capacity-occupied)::int AS available FROM hostel_rooms GROUP BY type`),
    pool.query(`SELECT category, COUNT(*)::int AS titles, SUM(available)::int AS available FROM books GROUP BY category`),
    pool.query(`SELECT u.name, s.department, ROUND(AVG(CASE WHEN ar.status IN ('Present','Late') THEN 100.0 ELSE 0 END),1)::float AS attendance_pct, ROUND(AVG(r.marks_obtained::numeric / NULLIF(ex.total_marks,0) * 100),1)::float AS avg_score FROM students s JOIN users u ON u.id = s.user_id LEFT JOIN enrollments en ON en.student_id = s.id LEFT JOIN attendance_sessions sess ON sess.course_id = en.course_id LEFT JOIN attendance_records ar ON ar.session_id = sess.id AND ar.student_id = s.id LEFT JOIN results r ON r.student_id = s.id LEFT JOIN exams ex ON ex.id = r.exam_id GROUP BY s.id, u.name, s.department HAVING COALESCE(AVG(CASE WHEN ar.status IN ('Present','Late') THEN 100.0 ELSE 0 END),0) < 75 OR COALESCE(AVG(r.marks_obtained::numeric / NULLIF(ex.total_marks,0) * 100),0) < 50 ORDER BY attendance_pct ASC LIMIT 15`),
    pool.query(`SELECT u.name, s.department, COUNT(*) FILTER (WHERE f.status='Pending' AND f.due_date < NOW())::int AS overdue, ROUND(SUM(f.amount) FILTER (WHERE f.status='Pending'))::float AS pending FROM fees f JOIN students s ON s.id = f.student_id JOIN users u ON u.id = s.user_id GROUP BY u.name, s.department HAVING COUNT(*) FILTER (WHERE f.status='Pending' AND f.due_date < NOW()) > 0 ORDER BY overdue DESC LIMIT 15`),
  ]);

  return {
    studentsByDepartment: students.rows,
    feeSummary: fees.rows,
    courses: courses.rows,
    attendanceByDepartment: attendance.rows,
    scoresByDepartment: results.rows,
    staffByDepartment: staff.rows,
    hostel: hostel.rows,
    libraryByCategory: library.rows,
    atRiskStudents: atRisk.rows,
    feeDefaulters: feeDefaults.rows,
  };
};
