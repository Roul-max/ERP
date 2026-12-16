import pool from '../config/db';

export const createRoom = async (data: any) => {
  const { rows } = await pool.query(
    `INSERT INTO hostel_rooms (name, room_number, capacity, occupied, type)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [data.name, data.roomNumber, data.capacity, data.occupied ?? 0, data.type]
  );
  return rows[0];
};

export const getAllRooms = async (query: any = {}) => {
  const page  = Math.max(parseInt(query.page)  || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || 12, 1), 100);
  const offset = (page - 1) * limit;
  const type = String(query.type || '').trim();

  const conditions: string[] = [];
  const params: any[] = [];
  let i = 1;
  if (type) { conditions.push(`type=$${i++}`); params.push(type); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await pool.query(`SELECT COUNT(*)::int AS c FROM hostel_rooms ${where}`, params);
  params.push(limit, offset);
  const { rows } = await pool.query(`SELECT * FROM hostel_rooms ${where} ORDER BY name, room_number LIMIT $${i++} OFFSET $${i++}`, params);
  return { rooms: rows, total: countRes.rows[0].c, page, pages: Math.max(1, Math.ceil(countRes.rows[0].c / limit)) };
};

export const updateRoom = async (id: string, data: any) => {
  const { rows } = await pool.query(
    `UPDATE hostel_rooms SET
       name=COALESCE($1,name),
       room_number=COALESCE($2,room_number),
       capacity=COALESCE($3,capacity),
       occupied=COALESCE($4,occupied),
       type=COALESCE($5,type)
     WHERE id=$6 RETURNING *`,
    [data.name ?? null, data.roomNumber ?? null, data.capacity ?? null, data.occupied ?? null, data.type ?? null, id]
  );
  return rows[0];
};

export const deleteRoom = async (id: string) => {
  await pool.query(`DELETE FROM hostel_rooms WHERE id=$1`, [id]);
};
