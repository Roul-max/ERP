import dotenv from 'dotenv';
dotenv.config();

import { Pool } from 'pg';
import logger from './logger';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not defined in environment variables');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  logger.error('Unexpected PostgreSQL pool error:', err);
});

export const connectDB = async () => {
  const client = await pool.connect();
  logger.info('Connected to PostgreSQL (Supabase)');
  client.release();
};

export default pool;
