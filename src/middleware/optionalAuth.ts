import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import config from '../config';
import { AuthRequest } from './auth';

export const optionalAuth = (req: AuthRequest, _res: Response, next: NextFunction): void => {
  const token = req.headers.authorization?.split(' ')[1];

  if (token) {
    try {
      const decoded = jwt.verify(token, config.jwt.secret) as { userId: number | string };
      req.userId = typeof decoded.userId === 'string' ? parseInt(decoded.userId, 10) : decoded.userId;
    } catch {
      // token 无效时继续，但不设置 userId
    }
  }

  next();
};
