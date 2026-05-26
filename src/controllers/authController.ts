import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AuthRequest } from '../middleware/auth';
import { UserModel } from '../models/User';
import config from '../config';

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export const AuthController = {
  async register(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { username, email, password } = req.body;

      if (!username || !email || !password) {
        res.status(400).json({ message: '用户名、邮箱和密码不能为空' });
        return;
      }

      if (username.length < 3 || username.length > 20) {
        res.status(400).json({ message: '用户名长度应为 3-20 个字符' });
        return;
      }

      if (!validateEmail(email)) {
        res.status(400).json({ message: '邮箱格式不正确' });
        return;
      }

      if (password.length < 6) {
        res.status(400).json({ message: '密码长度至少 6 位' });
        return;
      }

      const existingUsername = await UserModel.findByUsername(username);
      if (existingUsername) {
        res.status(409).json({ message: '用户名已被占用' });
        return;
      }

      const existingEmail = await UserModel.findByEmail(email);
      if (existingEmail) {
        res.status(409).json({ message: '邮箱已被注册' });
        return;
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const userId = await UserModel.create({
        username,
        email,
        password: hashedPassword,
        points: 0,
      });

      const token = jwt.sign({ userId }, config.jwt.secret, {
        expiresIn: config.jwt.expiresIn,
      });

      res.status(201).json({
        message: '注册成功',
        token,
        user: { id: userId, username, email, points: 0 },
      });
    } catch (error) {
      console.error('注册错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async login(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        res.status(400).json({ message: '用户名和密码不能为空' });
        return;
      }

      const user = await UserModel.findByUsername(username);
      if (!user) {
        res.status(401).json({ message: '用户名或密码错误' });
        return;
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        res.status(401).json({ message: '用户名或密码错误' });
        return;
      }

      const token = jwt.sign({ userId: user.id }, config.jwt.secret, {
        expiresIn: config.jwt.expiresIn,
      });

      res.json({
        message: '登录成功',
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          avatar: user.avatar,
          points: user.points,
        },
      });
    } catch (error) {
      console.error('登录错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      const user = await UserModel.findById(req.userId!);
      if (!user) {
        res.status(404).json({ message: '用户不存在' });
        return;
      }
      res.json({ user });
    } catch (error) {
      console.error('获取用户信息错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },
};
