import { Response } from 'express';

export const paginated = (res: Response, data: object, status = 200) =>
  res.status(status).json({ success: true, ...data });

export const single = (res: Response, data: object, status = 200) =>
  res.status(status).json({ success: true, data });
