import pool from '../config/db';

export const createRoom = async (data: any) => {
  const { rows } = await pool.query(
    `INSERT INTO hostel_rooms (name, room_number, capacity, occupied, type)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [data.name, data.roomNumber, data.capacity, data.occupied ?? 0, data.type]
  );
  return rows[0];
};

export const getAllRooms = async () => {
  const { rows } = await pool.query(`SELECT * FROM hostel_rooms ORDER BY name, room_number`);
  return rows;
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
