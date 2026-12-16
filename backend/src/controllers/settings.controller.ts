import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import pool from '../config/db';

export const getInstitutionSettings = async (_req: AuthRequest, res: Response) => {
  try {
    let { rows } = await pool.query(`SELECT * FROM institution_settings LIMIT 1`);
    if (!rows[0]) {
      const y = new Date().getFullYear();
      const ins = await pool.query(
        `INSERT INTO institution_settings (institution_name, email_domain, contact_email, academic_year_start, academic_year_end)
         VALUES ('ACE University','@university.edu','admin@university.edu',$1,$2) RETURNING *`,
        [y, y + 1]
      );
      rows = ins.rows;
    }
    const s = rows[0];
    res.json({
      institutionName: s.institution_name,
      emailDomain: s.email_domain,
      contactEmail: s.contact_email,
      academicYearStart: s.academic_year_start,
      academicYearEnd: s.academic_year_end,
      updatedAt: s.updated_at,
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const updateInstitutionSettings = async (req: AuthRequest, res: Response) => {
  try {
    const { institutionName, emailDomain, contactEmail, academicYearStart, academicYearEnd } = req.body || {};
    if (!institutionName) return res.status(400).json({ message: 'Institution name is required' });
    if (!emailDomain) return res.status(400).json({ message: 'Email domain is required' });
    if (!contactEmail) return res.status(400).json({ message: 'Contact email is required' });
    const start = Number(academicYearStart);
    const end = Number(academicYearEnd);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end)
      return res.status(400).json({ message: 'Academic year must be a valid range' });

    const { rows: existing } = await pool.query(`SELECT id FROM institution_settings LIMIT 1`);
    let result;
    if (existing[0]) {
      result = await pool.query(
        `UPDATE institution_settings SET institution_name=$1, email_domain=$2, contact_email=$3,
         academic_year_start=$4, academic_year_end=$5, updated_by=$6 WHERE id=$7 RETURNING *`,
        [institutionName.trim(), emailDomain.trim(), contactEmail.trim(), start, end, req.user?.id, existing[0].id]
      );
    } else {
      result = await pool.query(
        `INSERT INTO institution_settings (institution_name,email_domain,contact_email,academic_year_start,academic_year_end,updated_by)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [institutionName.trim(), emailDomain.trim(), contactEmail.trim(), start, end, req.user?.id]
      );
    }
    const s = result.rows[0];
    res.json({
      institutionName: s.institution_name, emailDomain: s.email_domain,
      contactEmail: s.contact_email, academicYearStart: s.academic_year_start,
      academicYearEnd: s.academic_year_end, updatedAt: s.updated_at,
    });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};
