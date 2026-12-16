import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import pool from '../config/db';

const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads', 'documents');
const ensureUploadsDir = () => fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const safeFileName = (name: string) =>
  name.trim().replace(/[^\w.\- ]+/g, '').replace(/\s+/g, '_') || 'document';

const parseBase64 = (value: string) => {
  const match = value.trim().match(/^data:([^;]+);base64,(.+)$/);
  if (match) return { mimeType: match[1], data: match[2] };
  return { mimeType: '', data: value.trim() };
};

const allowedMimeTypes = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
  'image/png', 'image/jpeg', 'text/plain',
]);

export const listDocuments = async (req: AuthRequest, res: Response) => {
  try {
    const q = String(req.query.q || '').trim();
    let query = `SELECT d.*, u.name AS uploader_name, u.email AS uploader_email
                 FROM documents d JOIN users u ON u.id = d.uploaded_by`;
    const params: any[] = [];
    if (q) {
      query += ` WHERE d.name ILIKE $1 OR d.original_name ILIKE $1`;
      params.push(`%${q}%`);
    }
    query += ` ORDER BY d.created_at DESC`;
    const { rows } = await pool.query(query, params);
    res.json(rows.map((r) => ({
      ...r,
      uploadedBy: { id: r.uploaded_by, name: r.uploader_name, email: r.uploader_email },
    })));
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const uploadDocument = async (req: AuthRequest, res: Response) => {
  try {
    ensureUploadsDir();
    const originalName = String(req.body.originalName || '').trim();
    const name = String(req.body.name || originalName || 'Document').trim();
    const declaredMime = String(req.body.mimeType || '').trim();
    const base64Raw = String(req.body.base64 || '').trim();

    if (!originalName) return res.status(400).json({ message: 'originalName is required' });
    if (!base64Raw) return res.status(400).json({ message: 'base64 is required' });

    const parsed = parseBase64(base64Raw);
    const mimeType = parsed.mimeType || declaredMime || 'application/octet-stream';
    if (mimeType && !allowedMimeTypes.has(mimeType))
      return res.status(400).json({ message: `Unsupported file type: ${mimeType}` });

    const buffer = Buffer.from(parsed.data, 'base64');
    if (buffer.length === 0) return res.status(400).json({ message: 'Invalid base64 data' });
    if (buffer.length > 15 * 1024 * 1024) return res.status(400).json({ message: 'File too large (max 15MB)' });

    const ext = path.extname(originalName) || '';
    const fileName = `${crypto.randomUUID()}-${safeFileName(path.basename(originalName, ext))}${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, fileName), buffer);

    const { rows } = await pool.query(
      `INSERT INTO documents (name, original_name, mime_type, size_bytes, file_name, uploaded_by)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [name, originalName, mimeType, buffer.length, fileName, req.user.id]
    );
    res.status(201).json(rows[0]);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const downloadDocument = async (req: AuthRequest, res: Response) => {
  try {
    const { rows } = await pool.query(`SELECT * FROM documents WHERE id=$1`, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ message: 'Document not found' });

    const filePath = path.join(UPLOADS_DIR, rows[0].file_name);
    if (!filePath.startsWith(UPLOADS_DIR)) return res.status(400).json({ message: 'Invalid document path' });
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'File missing on server' });

    res.setHeader('Content-Type', rows[0].mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFileName(rows[0].original_name)}"`);
    return res.sendFile(filePath);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteDocument = async (req: AuthRequest, res: Response) => {
  try {
    const { rows } = await pool.query(`DELETE FROM documents WHERE id=$1 RETURNING file_name`, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ message: 'Document not found' });

    try {
      const filePath = path.join(UPLOADS_DIR, rows[0].file_name);
      if (filePath.startsWith(UPLOADS_DIR) && fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch { /* ignore */ }

    res.json({ message: 'Document deleted' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
