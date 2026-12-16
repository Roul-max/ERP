import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import pool from '../config/db';
import { Resend } from 'resend';
import logger from '../config/logger';
import { AuthRequest } from '../middleware/auth.middleware';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const USER_FIELDS = `id, name, email, role, avatar, is_active, notif_email, notif_in_app, notif_sms`;

const generateAccessToken = (id: string, name: string, email: string, role: string) =>
  jwt.sign({ id, name, email, role }, process.env.JWT_SECRET!, { expiresIn: '15m' });

const generateRefreshToken = (id: string) =>
  jwt.sign({ id }, process.env.JWT_REFRESH_SECRET!, { expiresIn: '7d' });

const safeUser = (row: any) => ({
  _id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  avatar: row.avatar ?? null,
});

const issueTokens = async (userId: string, res: Response, user?: { name: string; email: string; role: string }) => {
  let u = user;
  if (!u) {
    const { rows } = await pool.query(`SELECT name, email, role FROM users WHERE id=$1`, [userId]);
    u = rows[0];
  }
  const accessToken  = generateAccessToken(userId, u!.name, u!.email, u!.role);
  const refreshToken = generateRefreshToken(userId);

  const hashed  = crypto.createHash('sha256').update(refreshToken).digest('hex');
  const expires  = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, hashed, expires]
  );

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return accessToken;
};

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) throw new AppError('Email and password are required', 400);

  const { rows } = await pool.query(
    `SELECT id, name, email, role, avatar, password FROM users WHERE email = $1 AND is_active = TRUE LIMIT 1`,
    [email]
  );
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = await issueTokens(user.id, res, { name: user.name, email: user.email, role: user.role });
  res.json({ ...safeUser(user), token });
});

export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const incoming = req.cookies?.refreshToken;
  if (!incoming) throw new AppError('No refresh token', 401);

  let payload: { id: string };
  try {
    payload = jwt.verify(incoming, process.env.JWT_REFRESH_SECRET!) as { id: string };
  } catch {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  const hashed = crypto.createHash('sha256').update(incoming).digest('hex');
  const { rows } = await pool.query(
    `DELETE FROM refresh_tokens WHERE token_hash = $1 AND expires_at > NOW() RETURNING user_id`,
    [hashed]
  );
  if (!rows[0]) throw new AppError('Refresh token revoked or expired', 401);

  const token = await issueTokens(payload.id, res);
  res.json({ token });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const incoming = req.cookies?.refreshToken;
  if (incoming) {
    const hashed = crypto.createHash('sha256').update(incoming).digest('hex');
    await pool.query(`DELETE FROM refresh_tokens WHERE token_hash = $1`, [hashed]);
  }
  res.clearCookie('refreshToken');
  res.json({ message: 'Logged out' });
});

export const getMe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT ${USER_FIELDS} FROM users WHERE id = $1`,
    [req.user.id]
  );
  if (!rows[0]) throw new AppError('User not found', 404);
  res.json(safeUser(rows[0]));
});

export const updateProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { name, email, password } = req.body;
  let query: string;
  let params: any[];

  if (password) {
    const hash = await bcrypt.hash(password, 10);
    query  = `UPDATE users SET name=COALESCE($1,name), email=COALESCE($2,email), password=$3 WHERE id=$4 RETURNING ${USER_FIELDS}`;
    params = [name, email, hash, req.user.id];
  } else {
    query  = `UPDATE users SET name=COALESCE($1,name), email=COALESCE($2,email) WHERE id=$3 RETURNING ${USER_FIELDS}`;
    params = [name, email, req.user.id];
  }

  const { rows } = await pool.query(query, params);
  if (!rows[0]) throw new AppError('User not found', 404);
  const token = generateAccessToken(rows[0].id, rows[0].name, rows[0].email, rows[0].role);
  res.json({ ...safeUser(rows[0]), token });
});

export const changePassword = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword)
    throw new AppError('Current and new password are required', 400);

  const { rows } = await pool.query(
    `SELECT id, password FROM users WHERE id = $1`,
    [req.user.id]
  );
  if (!rows[0]) throw new AppError('User not found', 404);
  if (!(await bcrypt.compare(currentPassword, rows[0].password)))
    throw new AppError('Current password is incorrect', 401);

  const hash = await bcrypt.hash(newPassword, 10);
  const { rows: updated } = await pool.query(
    `UPDATE users SET password=$1 WHERE id=$2 RETURNING ${USER_FIELDS}`,
    [hash, req.user.id]
  );
  // Revoke all existing refresh tokens on password change
  await pool.query(`DELETE FROM refresh_tokens WHERE user_id = $1`, [req.user.id]);
  const token = await issueTokens(updated[0].id, res, { name: updated[0].name, email: updated[0].email, role: updated[0].role });
  res.json({ ...safeUser(updated[0]), token });
});

export const updateAvatar = asyncHandler(async (req: AuthRequest, res: Response) => {
  const base64 = String(req.body?.base64 || '').trim();
  if (!base64) throw new AppError('base64 is required', 400);

  const match = base64.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) throw new AppError('Invalid image data URL', 400);

  const allowed = new Set(['image/png', 'image/jpeg', 'image/webp']);
  if (!allowed.has(match[1])) throw new AppError(`Unsupported image type: ${match[1]}`, 400);

  const buf = Buffer.from(match[2], 'base64');
  if (buf.length === 0) throw new AppError('Invalid base64 data', 400);
  if (buf.length > 500 * 1024) throw new AppError('Image too large (max 500KB)', 400);

  await pool.query(`UPDATE users SET avatar=$1 WHERE id=$2`, [base64, req.user.id]);
  res.json({ avatar: base64 });
});

export const deleteAvatar = asyncHandler(async (req: AuthRequest, res: Response) => {
  await pool.query(`UPDATE users SET avatar=NULL WHERE id=$1`, [req.user.id]);
  res.json({ avatar: null });
});

export const getPreferences = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query(
    `SELECT notif_email, notif_in_app, notif_sms FROM users WHERE id=$1`,
    [req.user.id]
  );
  if (!rows[0]) throw new AppError('User not found', 404);
  res.json({
    notificationPreferences: {
      email: rows[0].notif_email,
      inApp: rows[0].notif_in_app,
      sms: rows[0].notif_sms,
    },
  });
});

export const updatePreferences = asyncHandler(async (req: AuthRequest, res: Response) => {
  const prefs = req.body?.notificationPreferences || {};
  await pool.query(
    `UPDATE users SET notif_email=$1, notif_in_app=$2, notif_sms=$3 WHERE id=$4`,
    [Boolean(prefs.email ?? true), Boolean(prefs.inApp ?? true), Boolean(prefs.sms ?? false), req.user.id]
  );
  res.json({
    notificationPreferences: {
      email: Boolean(prefs.email ?? true),
      inApp: Boolean(prefs.inApp ?? true),
      sms: Boolean(prefs.sms ?? false),
    },
  });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body;
  const { rows } = await pool.query(`SELECT id FROM users WHERE email=$1`, [email]);
  // Always return 200 to prevent user enumeration
  if (!rows[0]) return res.status(200).json({ message: 'If that email exists, a reset link has been sent' });

  const resetToken = crypto.randomBytes(20).toString('hex');
  const hashed     = crypto.createHash('sha256').update(resetToken).digest('hex');
  const expire     = new Date(Date.now() + 10 * 60 * 1000);

  await pool.query(
    `UPDATE users SET reset_token=$1, reset_expire=$2 WHERE id=$3`,
    [hashed, expire, rows[0].id]
  );

  const frontendBase = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
  const resetUrl     = `${frontendBase}/#/reset-password/${resetToken}`;

  if (resend) {
    await resend.emails.send({
      from: 'ACE ERP <noreply@aceuniversity.edu>',
      to: email,
      subject: 'Password Reset Request',
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:auto">
          <h2 style="color:#1e40af">Reset your password</h2>
          <p>Click the button below to reset your ACE ERP password. This link expires in 10 minutes.</p>
          <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#2563eb;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">Reset Password</a>
          <p style="color:#6b7280;font-size:12px;margin-top:24px">If you didn't request this, ignore this email.</p>
        </div>`,
    });
  } else {
    logger.info(`Password reset link for ${email}: ${resetUrl}`);
  }

  res.status(200).json({ message: 'If that email exists, a reset link has been sent' });
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const hashed = crypto.createHash('sha256').update(req.params.resettoken).digest('hex');
  const { rows } = await pool.query(
    `SELECT id FROM users WHERE reset_token=$1 AND reset_expire > NOW()`,
    [hashed]
  );
  if (!rows[0]) throw new AppError('Invalid or expired token', 400);

  const hash = await bcrypt.hash(req.body.password, 10);
  const { rows: updated } = await pool.query(
    `UPDATE users SET password=$1, reset_token=NULL, reset_expire=NULL WHERE id=$2 RETURNING ${USER_FIELDS}`,
    [hash, rows[0].id]
  );
  const token = await issueTokens(updated[0].id, res, { name: updated[0].name, email: updated[0].email, role: updated[0].role });
  res.json({ ...safeUser(updated[0]), token });
});


