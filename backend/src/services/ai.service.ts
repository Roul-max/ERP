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
