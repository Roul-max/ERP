import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import pool from '../config/db';
import { asyncHandler } from '../utils/asyncHandler';

export const getOverview = asyncHandler(async (req: AuthRequest, res: Response) => {
  const rangeDays = Math.min(Math.max(Number(req.query.rangeDays || 30), 7), 365);

    const [
      usersRes, studentsRes, coursesRes, feesRes,
      byDeptRes, byBatchRes, paidByMonthRes, pendingByMonthRes,
      feesByTypeRes, signupsByDayRes, unreadRes,
      attByDayRes, perfByExamRes,
    ] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS c FROM users`),
      pool.query(`SELECT COUNT(*)::int AS c FROM students`),
      pool.query(`SELECT COUNT(*)::int AS c FROM courses`),
      pool.query(`SELECT status, COUNT(*)::int AS count, SUM(amount)::float AS amount FROM fees GROUP BY status`),
      pool.query(`SELECT department, COUNT(*)::int AS count FROM students GROUP BY department ORDER BY count DESC`),
      pool.query(`SELECT batch, COUNT(*)::int AS count FROM students GROUP BY batch ORDER BY batch`),
      pool.query(
        `SELECT TO_CHAR(COALESCE(payment_date, due_date),'YYYY-MM') AS month, SUM(amount)::float AS amount, COUNT(*)::int AS count
         FROM fees WHERE status='Paid' AND COALESCE(payment_date, due_date) >= NOW() - ($1 || ' days')::interval
         GROUP BY month ORDER BY month`,
        [rangeDays]
      ),
      pool.query(
        `SELECT TO_CHAR(due_date,'YYYY-MM') AS month, SUM(amount)::float AS amount, COUNT(*)::int AS count
         FROM fees WHERE status='Pending' AND due_date >= NOW() - ($1 || ' days')::interval
         GROUP BY month ORDER BY month`,
        [rangeDays]
      ),
      pool.query(
        `SELECT type, SUM(amount)::float AS amount, COUNT(*)::int AS count
         FROM fees WHERE due_date >= NOW() - ($1 || ' days')::interval
         GROUP BY type ORDER BY amount DESC`,
        [rangeDays]
      ),
      pool.query(
        `SELECT TO_CHAR(created_at,'YYYY-MM-DD') AS day, COUNT(*)::int AS count
         FROM users WHERE created_at >= NOW() - ($1 || ' days')::interval
         GROUP BY day ORDER BY day`,
        [rangeDays]
      ),
      pool.query(`SELECT COUNT(*)::int AS c FROM notifications WHERE recipient_id=$1 AND read=FALSE`, [req.user.id]),
      pool.query(
        `SELECT TO_CHAR(s.date,'YYYY-MM-DD') AS day, ar.status, COUNT(*)::int AS count
         FROM attendance_records ar
         JOIN attendance_sessions s ON s.id = ar.session_id
         WHERE s.date >= NOW() - ($1 || ' days')::interval
         GROUP BY day, ar.status`,
        [rangeDays]
      ),
      pool.query(
        `SELECT e.id, e.name, e.date, e.total_marks,
                AVG(r.marks_obtained)::float AS avg_marks, COUNT(r.id)::int AS count
         FROM results r JOIN exams e ON e.id = r.exam_id
         WHERE e.date >= NOW() - ($1 || ' days')::interval
         GROUP BY e.id ORDER BY e.date LIMIT 12`,
        [rangeDays]
      ),
    ]);

    const feeSummary = feesRes.rows.reduce(
      (acc: any, row: any) => {
        acc.byStatus[row.status] = { count: row.count, amount: row.amount };
        acc.totalCount += row.count;
        acc.totalAmount += row.amount;
        return acc;
      },
      { byStatus: {}, totalCount: 0, totalAmount: 0 }
    );

    const attMap = new Map<string, { present: number; absent: number; late: number; total: number }>();
    for (const r of attByDayRes.rows) {
      const cur = attMap.get(r.day) || { present: 0, absent: 0, late: 0, total: 0 };
      if (r.status === 'Present') cur.present += r.count;
      else if (r.status === 'Absent') cur.absent += r.count;
      else if (r.status === 'Late') cur.late += r.count;
      cur.total += r.count;
      attMap.set(r.day, cur);
    }
    const attendanceByDay = [...attMap.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([day, v]) => ({
      day, ...v,
      rate: v.total === 0 ? 0 : Math.round(((v.present + v.late) / v.total) * 1000) / 10,
    }));

    res.json({
      rangeDays,
      totals: {
        users: usersRes.rows[0].c,
        students: studentsRes.rows[0].c,
        courses: coursesRes.rows[0].c,
        unreadNotifications: unreadRes.rows[0].c,
      },
      fees: feeSummary,
      studentsByDepartment: byDeptRes.rows,
      studentsByBatch: byBatchRes.rows,
      paidByMonth: paidByMonthRes.rows,
      pendingByMonth: pendingByMonthRes.rows,
      feesByType: feesByTypeRes.rows,
      signupsByDay: signupsByDayRes.rows,
      attendanceByDay,
      performanceByExam: perfByExamRes.rows.map((r) => ({
        examId: r.id, name: r.name, date: r.date,
        averagePercent: r.total_marks > 0 ? Math.round((r.avg_marks / r.total_marks) * 1000) / 10 : 0,
        submissions: r.count,
      })),
    });
});
