import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import pool from '../config/db';
import { emitToUser } from '../config/socket';

export const sendNotification = async (req: AuthRequest, res: Response) => {
  try {
    const { recipientId, title, message, type, channel, roles } = req.body;
    if (!title || !message) return res.status(400).json({ message: 'title and message are required' });

    const normalizedChannel = channel === 'email' ? 'email' : 'inApp';
    const roleFilter: string[] = Array.isArray(roles) ? roles.map(String) : [];

    let userQuery = `SELECT id, notif_email, notif_in_app FROM users WHERE is_active=TRUE`;
    const userParams: any[] = [];
    if (recipientId) {
      userQuery += ` AND id=$1`;
      userParams.push(recipientId);
    } else if (roleFilter.length) {
      userQuery += ` AND role = ANY($1)`;
      userParams.push(roleFilter);
    }
    const { rows: users } = await pool.query(userQuery, userParams);

    const { rows: bcRows } = await pool.query(
      `INSERT INTO notification_broadcasts
         (created_by, title, message, type, channel, audience_recipient_id, audience_roles, audience_all_active, matched_users)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [req.user.id, title, message, type || 'info', normalizedChannel,
       recipientId || null, roleFilter.length ? roleFilter : null, !recipientId, users.length]
    );
    const broadcastId = bcRows[0].id;

    let inAppCreated = 0;
    let emailPlanned = 0;

    if (normalizedChannel === 'inApp') {
      const eligible = users.filter((u: any) => u.notif_in_app !== false);
      for (const u of eligible) {
        const { rows: notifRows } = await pool.query(
          `INSERT INTO notifications (recipient_id, sender_id, broadcast_id, title, message, type, channel)
           VALUES ($1,$2,$3,$4,$5,$6,'inApp') RETURNING *`,
          [u.id, req.user.id, broadcastId, title, message, type || 'info']
        );
        emitToUser(u.id, 'notification', notifRows[0]);
      }
      inAppCreated = eligible.length;
    } else {
      emailPlanned = users.filter((u: any) => u.notif_email !== false).length;
    }

    await pool.query(
      `UPDATE notification_broadcasts SET in_app_created=$1, email_planned=$2 WHERE id=$3`,
      [inAppCreated, emailPlanned, broadcastId]
    );

    res.status(201).json({
      broadcastId,
      channel: normalizedChannel,
      stats: { matchedUsers: users.length, inAppCreated, emailPlanned },
      message: normalizedChannel === 'inApp'
        ? `In-app broadcast created for ${inAppCreated} users`
        : `Email broadcast planned for ${emailPlanned} users`,
    });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const getMyNotifications = async (req: AuthRequest, res: Response) => {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM notifications WHERE recipient_id=$1 ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const markRead = async (req: AuthRequest, res: Response) => {
  try {
    await pool.query(`UPDATE notifications SET read=TRUE WHERE id=$1`, [req.params.id]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const listBroadcasts = async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(Number(req.query.page || 1), 1);
    const limit = Math.min(Math.max(Number(req.query.limit || 20), 5), 100);
    const offset = (page - 1) * limit;
    const channel = String(req.query.channel || '');

    let where = `WHERE created_by=$1`;
    const params: any[] = [req.user.id];
    if (channel === 'inApp' || channel === 'email') {
      where += ` AND channel=$2`;
      params.push(channel);
    }

    const countRes = await pool.query(`SELECT COUNT(*) FROM notification_broadcasts ${where}`, params);
    const total = parseInt(countRes.rows[0].count);

    params.push(limit, offset);
    const { rows } = await pool.query(
      `SELECT * FROM notification_broadcasts ${where} ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({ page, pages: Math.max(1, Math.ceil(total / limit)), total, broadcasts: rows });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
