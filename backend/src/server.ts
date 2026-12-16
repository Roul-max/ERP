import http from 'http';
import dotenv from 'dotenv';
dotenv.config();
import './config/env'; // fail fast on missing env vars
import app from './app';
import logger from './config/logger';
import pool, { connectDB } from './config/db';
import bcrypt from 'bcryptjs';
import { initSocket } from './config/socket';

const PORT = process.env.PORT || 5001;

const startServer = async () => {
  try {
    await connectDB();

    const { rows } = await pool.query(
      `SELECT id FROM users WHERE role = 'admin' LIMIT 1`
    );
    if (rows.length === 0) {
      const hash = await bcrypt.hash('admin123', 10);
      await pool.query(
        `INSERT INTO users (name, email, password, role, is_active)
         VALUES ($1, $2, $3, 'admin', TRUE)
         ON CONFLICT (email) DO NOTHING`,
        ['System Admin', 'admin@university.com', hash]
      );
      logger.info('Admin user seeded: admin@university.com / admin123');
    }

    const httpServer = http.createServer(app);
    initSocket(httpServer);

    httpServer.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
    });

    const shutdown = async (signal: string) => {
      logger.info(`${signal} received — shutting down gracefully`);
      httpServer.close(async () => {
        await pool.end();
        logger.info('PostgreSQL pool closed');
        process.exit(0);
      });
      // Force exit if graceful shutdown takes too long
      setTimeout(() => process.exit(1), 10_000).unref();
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT',  () => shutdown('SIGINT'));

  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('ECONNREFUSED')) {
      logger.error('PostgreSQL connection refused. Check DATABASE_URL in .env');
    }
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
