import pool from '../config/db';

export const createBook = async (data: any) => {
  const { rows } = await pool.query(
    `INSERT INTO books (title, author, isbn, category, quantity, available)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [data.title, data.author, data.isbn, data.category, data.quantity, data.available]
  );
  return rows[0];
};

export const getAllBooks = async (query: any = {}) => {
  const page  = Math.max(parseInt(query.page)  || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || 12, 1), 100);
  const offset = (page - 1) * limit;
  const q = String(query.q || '').trim();

  const conditions: string[] = [];
  const params: any[] = [];
  let i = 1;
  if (q) { conditions.push(`(title ILIKE $${i++} OR author ILIKE $${i++} OR category ILIKE $${i++})`); params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await pool.query(`SELECT COUNT(*)::int AS c FROM books ${where}`, params);
  params.push(limit, offset);
  const { rows } = await pool.query(`SELECT * FROM books ${where} ORDER BY title LIMIT $${i++} OFFSET $${i++}`, params);
  return { books: rows, total: countRes.rows[0].c, page, pages: Math.max(1, Math.ceil(countRes.rows[0].c / limit)) };
};

export const updateBook = async (id: string, data: any) => {
  const { rows } = await pool.query(
    `UPDATE books SET
       title=COALESCE($1,title),
       author=COALESCE($2,author),
       isbn=COALESCE($3,isbn),
       category=COALESCE($4,category),
       quantity=COALESCE($5,quantity),
       available=COALESCE($6,available)
     WHERE id=$7 RETURNING *`,
    [data.title ?? null, data.author ?? null, data.isbn ?? null, data.category ?? null, data.quantity ?? null, data.available ?? null, id]
  );
  return rows[0];
};

export const deleteBook = async (id: string) => {
  await pool.query(`DELETE FROM books WHERE id=$1`, [id]);
};
