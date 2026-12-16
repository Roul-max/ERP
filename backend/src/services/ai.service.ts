import pool from '../config/db';

export const getAtRiskStudents = async () => {
  const { rows } = await pool.query(`
    SELECT
      s.id,
      u.name,
      s.department,
      s.batch,
      s.roll_number,
      ROUND(
        COALESCE(
          AVG(CASE WHEN ar.status = 'Present' OR ar.status = 'Late' THEN 100.0 ELSE 0 END),
          0
        ), 1
      )::float AS attendance_pct,
      ROUND(
        COALESCE(
          AVG(r.marks_obtained::numeric / NULLIF(e.total_marks, 0) * 100),
          0
        ), 1
      )::float AS avg_score
    FROM students s
    JOIN users u ON u.id = s.user_id
    LEFT JOIN enrollments en ON en.student_id = s.id
    LEFT JOIN attendance_sessions sess ON sess.course_id = en.course_id
    LEFT JOIN attendance_records ar ON ar.session_id = sess.id AND ar.student_id = s.id
    LEFT JOIN results r ON r.student_id = s.id
    LEFT JOIN exams e ON e.id = r.exam_id
    GROUP BY s.id, u.name, s.department, s.batch, s.roll_number
    HAVING
      COALESCE(AVG(CASE WHEN ar.status = 'Present' OR ar.status = 'Late' THEN 100.0 ELSE 0 END), 0) < 75
      OR COALESCE(AVG(r.marks_obtained::numeric / NULLIF(e.total_marks, 0) * 100), 0) < 50
    ORDER BY attendance_pct ASC
    LIMIT 50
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
      s.id,
      u.name,
      s.roll_number,
      s.department,
      COUNT(*) FILTER (WHERE f.status = 'Pending' AND f.due_date < NOW())::int AS overdue_count,
      COALESCE(SUM(f.amount) FILTER (WHERE f.status = 'Pending'), 0)::float AS pending_amount,
      MAX(f.payment_date) AS last_paid_date
    FROM students s
    JOIN users u ON u.id = s.user_id
    JOIN fees f ON f.student_id = s.id
    GROUP BY s.id, u.name, s.roll_number, s.department
    HAVING COUNT(*) FILTER (WHERE f.status = 'Pending' AND f.due_date < NOW()) > 0
    ORDER BY overdue_count DESC, pending_amount DESC
    LIMIT 50
  `);
  return rows;
};

export const getFullContext = async () => {
  const [students, fees, courses, attendance, results, staff, hostel, library, atRisk, feeDefaults] = await Promise.all([
    // counts only
    pool.query(`SELECT COUNT(*)::int AS total, department FROM students GROUP BY department`),
    // fee summary by status
    pool.query(`SELECT status, COUNT(*)::int AS count, SUM(amount)::float AS total FROM fees GROUP BY status`),
    // courses summary
    pool.query(`
      SELECT c.name, c.department, c.semester, u.name AS faculty,
             COUNT(e.id)::int AS enrolled
      FROM courses c
      LEFT JOIN users u ON u.id = c.faculty_id
      LEFT JOIN enrollments e ON e.course_id = c.id
      GROUP BY c.id, u.name ORDER BY c.department
    `),
    // attendance by department
    pool.query(`
      SELECT s.department,
             ROUND(AVG(CASE WHEN ar.status IN ('Present','Late') THEN 100.0 ELSE 0 END),1)::float AS avg_pct
      FROM attendance_records ar
      JOIN attendance_sessions sess ON sess.id = ar.session_id
      JOIN courses c ON c.id = sess.course_id
      JOIN students s ON s.id = ar.student_id
      GROUP BY s.department
    `),
    // top 10 scorers and bottom 10
    pool.query(`
      SELECT u.name, s.department,
             ROUND(AVG(r.marks_obtained::numeric / NULLIF(ex.total_marks,0) * 100),1)::float AS avg_score
      FROM results r
      JOIN students s ON s.id = r.student_id
      JOIN users u ON u.id = s.user_id
      JOIN exams ex ON ex.id = r.exam_id
      GROUP BY u.name, s.department
      ORDER BY avg_score DESC LIMIT 20
    `),
    // staff count + salary by department
    pool.query(`
      SELECT department, COUNT(*)::int AS count, SUM(salary)::float AS total_salary
      FROM staff GROUP BY department
    `),
    // hostel with available seats
    pool.query(`
      SELECT type,
             SUM(capacity)::int AS total_capacity,
             SUM(occupied)::int AS total_occupied,
             SUM(capacity - occupied)::int AS available_seats
      FROM hostel_rooms GROUP BY type
    `),
    // low stock books
    pool.query(`SELECT title, author, category, available FROM books ORDER BY available ASC LIMIT 20`),
    // at risk students (top 20)
    pool.query(`
      SELECT u.name, s.department, s.roll_number,
             ROUND(AVG(CASE WHEN ar.status IN ('Present','Late') THEN 100.0 ELSE 0 END),1)::float AS attendance_pct,
             ROUND(AVG(r.marks_obtained::numeric / NULLIF(ex.total_marks,0) * 100),1)::float AS avg_score
      FROM students s
      JOIN users u ON u.id = s.user_id
      LEFT JOIN enrollments en ON en.student_id = s.id
      LEFT JOIN attendance_sessions sess ON sess.course_id = en.course_id
      LEFT JOIN attendance_records ar ON ar.session_id = sess.id AND ar.student_id = s.id
      LEFT JOIN results r ON r.student_id = s.id
      LEFT JOIN exams ex ON ex.id = r.exam_id
      GROUP BY s.id, u.name, s.department, s.roll_number
      HAVING
        COALESCE(AVG(CASE WHEN ar.status IN ('Present','Late') THEN 100.0 ELSE 0 END),0) < 75
        OR COALESCE(AVG(r.marks_obtained::numeric / NULLIF(ex.total_marks,0) * 100),0) < 50
      ORDER BY attendance_pct ASC LIMIT 20
    `),
    // fee defaulters (top 20)
    pool.query(`
      SELECT u.name, s.department,
             COUNT(*) FILTER (WHERE f.status='Pending' AND f.due_date < NOW())::int AS overdue,
             SUM(f.amount) FILTER (WHERE f.status='Pending')::float AS pending_amount
      FROM fees f
      JOIN students s ON s.id = f.student_id
      JOIN users u ON u.id = s.user_id
      GROUP BY u.name, s.department
      HAVING COUNT(*) FILTER (WHERE f.status='Pending' AND f.due_date < NOW()) > 0
      ORDER BY overdue DESC LIMIT 20
    `),
  ]);

  return {
    studentsByDepartment: students.rows,
    feeSummary: fees.rows,
    courses: courses.rows,
    attendanceByDepartment: attendance.rows,
    topStudentsByScore: results.rows,
    staffByDepartment: staff.rows,
    hostelSummary: hostel.rows,
    lowStockBooks: library.rows,
    atRiskStudents: atRisk.rows,
    feeDefaulters: feeDefaults.rows,
  };
};
  const [students, fees, courses, attendance, results, staff, hostel, library] = await Promise.all([
    pool.query(`
      SELECT u.name, s.roll_number, s.department, s.batch
      FROM students s JOIN users u ON u.id = s.user_id
      ORDER BY s.department, u.name LIMIT 100
    `),
    pool.query(`
      SELECT u.name, s.department, f.type, f.amount, f.status, f.due_date, f.payment_date
      FROM fees f
      JOIN students s ON s.id = f.student_id
      JOIN users u ON u.id = s.user_id
      ORDER BY f.due_date DESC LIMIT 200
    `),
    pool.query(`
      SELECT c.name, c.code, c.department, c.semester, c.credits,
             u.name AS faculty_name,
             COUNT(e.id)::int AS enrolled_count
      FROM courses c
      LEFT JOIN users u ON u.id = c.faculty_id
      LEFT JOIN enrollments e ON e.course_id = c.id
      GROUP BY c.id, u.name
      ORDER BY c.department, c.semester
    `),
    pool.query(`
      SELECT s.department,
             COUNT(*) FILTER (WHERE ar.status='Present')::int AS present,
             COUNT(*) FILTER (WHERE ar.status='Absent')::int AS absent,
             COUNT(*) FILTER (WHERE ar.status='Late')::int AS late,
             ROUND(AVG(CASE WHEN ar.status='Present' OR ar.status='Late' THEN 100.0 ELSE 0 END),1)::float AS avg_attendance_pct
      FROM attendance_records ar
      JOIN attendance_sessions sess ON sess.id = ar.session_id
      JOIN courses c ON c.id = sess.course_id
      JOIN students s ON s.id = ar.student_id
      GROUP BY s.department
    `),
    pool.query(`
      SELECT u.name AS student_name, s.department, co.name AS course_name,
             r.marks_obtained, ex.total_marks, r.grade,
             ROUND((r.marks_obtained::numeric / NULLIF(ex.total_marks,0) * 100),1)::float AS score_pct
      FROM results r
      JOIN students s ON s.id = r.student_id
      JOIN users u ON u.id = s.user_id
      JOIN exams ex ON ex.id = r.exam_id
      JOIN courses co ON co.id = ex.course_id
      ORDER BY score_pct ASC LIMIT 100
    `),
    pool.query(`
      SELECT u.name, st.department, st.designation, st.salary
      FROM staff st JOIN users u ON u.id = st.user_id
      ORDER BY st.department
    `),
    pool.query(`
      SELECT name, room_number, type, capacity, occupied,
             (capacity - occupied) AS available_seats,
             ROUND((occupied::numeric / NULLIF(capacity,0) * 100),1)::float AS occupancy_pct
      FROM hostel_rooms ORDER BY type, room_number
    `),
    pool.query(`
      SELECT title, author, category, quantity, available
      FROM books ORDER BY available ASC LIMIT 50
    `),
  ]);

  return {
    students: students.rows,
    fees: fees.rows,
    courses: courses.rows,
    attendanceByDepartment: attendance.rows,
    examResults: results.rows,
    staff: staff.rows,
    hostelRooms: hostel.rows,
    library: library.rows,
  };
};
