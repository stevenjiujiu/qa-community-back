import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import config from '../config';

export interface AuthRequest extends Request {
  userId?: number;
}

export const auth = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    res.status(401).json({ message: '未提供认证令牌' });
    return;
  }

  try {
    const decoded = jwt.verify(token, config.jwt.secret) as { userId: number | string };
    req.userId = typeof decoded.userId === 'string' ? parseInt(decoded.userId, 10) : decoded.userId;
    next();
  } catch {
    res.status(401).json({ message: '令牌无效或已过期' });
  }
};
