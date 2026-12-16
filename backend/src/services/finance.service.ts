import pool from '../config/db';

export const createFee = async (data: any) => {
  const { rows } = await pool.query(
    `INSERT INTO fees (student_id, amount, type, due_date, status)
     VALUES ($1,$2,$3,$4,'Pending') RETURNING *`,
    [data.student, data.amount, data.type, data.dueDate]
  );
  return rows[0];
};

export const getFeesByStudent = async (userId: string) => {
  const { rows: s } = await pool.query(`SELECT id FROM students WHERE user_id=$1`, [userId]);
  if (!s[0]) throw new Error('Student not found');
  const { rows } = await pool.query(
    `SELECT * FROM fees WHERE student_id=$1 ORDER BY due_date DESC`,
    [s[0].id]
  );
  return rows;
};

export const getAllFees = async (query: any = {}) => {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || 20, 5), 100);
  const offset = (page - 1) * limit;
  const status = query.status && query.status !== 'All' ? query.status : null;

  const conditions: string[] = [];
  const params: any[] = [];
  let i = 1;
  if (status) { conditions.push(`f.status=$${i++}`); params.push(status); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await pool.query(
    `SELECT COUNT(*) FROM fees f ${where}`, params
  );
  const total = parseInt(countRes.rows[0].count);

  params.push(limit, offset);
  const { rows } = await pool.query(
    `SELECT f.id, f.student_id, f.amount, f.type, f.due_date, f.status,
            f.transaction_id, f.payment_date, f.created_at, f.updated_at,
            u.name AS student_name, u.email AS student_email, s.roll_number
     FROM fees f
     JOIN students s ON s.id = f.student_id
     JOIN users u ON u.id = s.user_id
     ${where}
     ORDER BY u.name ASC, f.due_date DESC
     LIMIT $${i++} OFFSET $${i++}`,
    params
  );
  const fees = rows.map((r) => ({
    id: r.id, student_id: r.student_id, amount: r.amount, type: r.type,
    due_date: r.due_date, status: r.status, transaction_id: r.transaction_id,
    payment_date: r.payment_date, created_at: r.created_at, updated_at: r.updated_at,
    student: { id: r.student_id, roll_number: r.roll_number, user: { name: r.student_name, email: r.student_email } },
  }));
  return { fees, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
};

export const payFee = async (feeId: string, transactionId: string) => {
  const { rows: existing } = await pool.query(`SELECT status FROM fees WHERE id=$1`, [feeId]);
  if (!existing[0]) throw new Error('Fee not found');
  if (existing[0].status === 'Paid') throw new Error('Fee is already paid');

  const { rows } = await pool.query(
    `UPDATE fees SET status='Paid', transaction_id=$1, payment_date=NOW()
     WHERE id=$2 RETURNING *`,
    [transactionId, feeId]
  );
  return rows[0];
};
