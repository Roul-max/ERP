import pool from '../config/db';

export const createBook = async (data: any) => {
  const { rows } = await pool.query(
    `INSERT INTO books (title, author, isbn, category, quantity, available)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [data.title, data.author, data.isbn, data.category, data.quantity, data.available]
  );
  return rows[0];
};

export const getAllBooks = async () => {
  const { rows } = await pool.query(`SELECT * FROM books ORDER BY title`);
  return rows;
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
