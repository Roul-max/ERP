import pool from '../config/db';
import bcrypt from 'bcryptjs';

export const createStudent = async (data: any) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const hash = await bcrypt.hash(data.password, 10);
    const { rows: userRows } = await client.query(
      `INSERT INTO users (name, email, password, role, is_active)
       VALUES ($1,$2,$3,'student',TRUE) RETURNING id`,
      [data.name, data.email, hash]
    );
    const userId = userRows[0].id;
    const { rows } = await client.query(
      `INSERT INTO students (user_id, roll_number, department, batch, contact_number, address)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [userId, data.rollNumber, data.department, data.batch, data.contactNumber || null, data.address || null]
    );
    await client.query('COMMIT');
    return { ...rows[0], user: { id: userId, name: data.name, email: data.email } };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

export const getAllStudents = async (query: any) => {
  const page = parseInt(query.page) || 1;
  const limit = parseInt(query.limit) || 10;
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const params: any[] = [];
  let i = 1;

  if (query.department) {
    conditions.push(`s.department ILIKE $${i++}`);
    params.push(`%${query.department}%`);
  }
  if (query.batch) {
    conditions.push(`s.batch ILIKE $${i++}`);
    params.push(`%${query.batch}%`);
  }
  if (query.name) {
    conditions.push(`u.name ILIKE $${i++}`);
    params.push(`%${query.name}%`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await pool.query(
    `SELECT COUNT(*) FROM students s JOIN users u ON u.id = s.user_id ${where}`,
    params
  );
  const total = parseInt(countRes.rows[0].count);

  params.push(limit, offset);
  const { rows } = await pool.query(
    `SELECT s.id, s.user_id, s.roll_number, s.department, s.batch,
            s.contact_number, s.address, s.created_at, s.updated_at,
            u.name AS user_name, u.email AS user_email, u.is_active
     FROM students s JOIN users u ON u.id = s.user_id
     ${where}
     ORDER BY s.created_at DESC
     LIMIT $${i++} OFFSET $${i++}`,
    params
  );

  const students = rows.map((r) => ({
    id: r.id, user_id: r.user_id, roll_number: r.roll_number,
    department: r.department, batch: r.batch,
    contact_number: r.contact_number, address: r.address,
    created_at: r.created_at, updated_at: r.updated_at,
    user: { id: r.user_id, name: r.user_name, email: r.user_email, isActive: r.is_active },
  }));

  return { students, total, page, pages: Math.ceil(total / limit) };
};

export const updateStudent = async (id: string, data: any) => {
  const { rows: existing } = await pool.query(`SELECT user_id FROM students WHERE id=$1`, [id]);
  if (!existing[0]) throw new Error('Student not found');

  if (data.name || data.email) {
    await pool.query(
      `UPDATE users SET name=COALESCE($1,name), email=COALESCE($2,email) WHERE id=$3`,
      [data.name || null, data.email || null, existing[0].user_id]
    );
  }

  const { rows } = await pool.query(
    `UPDATE students SET
       department=COALESCE($1,department),
       batch=COALESCE($2,batch),
       contact_number=COALESCE($3,contact_number),
       address=COALESCE($4,address)
     WHERE id=$5 RETURNING *`,
    [data.department || null, data.batch || null, data.contactNumber || null, data.address || null, id]
  );
  return rows[0];
};

export const deleteStudent = async (id: string) => {
  const { rows } = await pool.query(`SELECT user_id FROM students WHERE id=$1`, [id]);
  if (!rows[0]) throw new Error('Student not found');
  await pool.query(`DELETE FROM users WHERE id=$1`, [rows[0].user_id]);
};
