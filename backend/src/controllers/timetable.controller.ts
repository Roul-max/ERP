import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import pool from '../config/db';

export const createEntry = async (req: AuthRequest, res: Response) => {
  try {
    const { day, startTime, endTime, subject, classOrBatch, teacher } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO timetable (day, start_time, end_time, subject, class_or_batch, teacher)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [day, startTime, endTime, subject, classOrBatch, teacher]
    );
    res.status(201).json(rows[0]);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const getTimetable = async (req: AuthRequest, res: Response) => {
  try {
    const { classOrBatch } = req.query;
    let query = `SELECT * FROM timetable`;
    const params: any[] = [];
    if (classOrBatch) { query += ` WHERE class_or_batch=$1`; params.push(classOrBatch); }
    query += ` ORDER BY day, start_time`;
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getBatches = async (_req: AuthRequest, res: Response) => {
  try {
    const { rows } = await pool.query(
      `SELECT DISTINCT class_or_batch FROM timetable ORDER BY class_or_batch`
    );
    res.json(rows.map((r) => r.class_or_batch));
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteEntry = async (req: AuthRequest, res: Response) => {
  try {
    await pool.query(`DELETE FROM timetable WHERE id=$1`, [req.params.id]);
    res.json({ message: 'Entry removed' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
