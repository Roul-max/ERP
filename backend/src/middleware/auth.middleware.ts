import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'faculty' | 'student';
  is_active: boolean;
  avatar: string | null;
  notif_email: boolean;
  notif_in_app: boolean;
  notif_sms: boolean;
}

// Augment Express Request globally so all route handlers get the type
declare global {
  namespace Express {
    interface Request {
      user: AuthUser;
    }
  }
}

// AuthRequest is now just Request — kept as alias for clarity
export type AuthRequest = Request;

export const protect = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer')) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: string; name: string; email: string; role: string;
    };

    req.user = {
      id: decoded.id,
      name: decoded.name,
      email: decoded.email,
      role: decoded.role as AuthUser['role'],
      is_active: true,
      avatar: null,
      notif_email: true,
      notif_in_app: true,
      notif_sms: false,
    };
    return next();
  } catch {
    return res.status(401).json({ message: 'Not authorized, token failed' });
  }
};

export const authorize = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: `Role ${req.user?.role} is not authorized` });
    }
    next();
  };
};
