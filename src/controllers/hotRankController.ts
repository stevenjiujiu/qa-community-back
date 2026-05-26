import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import pool from '../config/database';
import { RowDataPacket } from 'mysql2';

interface HotItem {
  id: number;
  title: string;
  type: 'question' | 'article';
  heat: number;
}

export const HotRankController = {
  async getHotRank(_req: AuthRequest, res: Response): Promise<void> {
    try {
      const limit = 5;

      const [questionRows] = await pool.execute<RowDataPacket[]>(
        `SELECT id, title, (views * 1 + votes * 3 + answers_count * 5) as heat
         FROM questions
         ORDER BY heat DESC, created_at DESC
         LIMIT ?`,
        [limit]
      );

      const [articleRows] = await pool.execute<RowDataPacket[]>(
        `SELECT id, title, (views * 1 + votes * 3) as heat
         FROM articles
         WHERE is_published = 1
         ORDER BY heat DESC, created_at DESC
         LIMIT ?`,
        [limit]
      );

      const questions = (questionRows as HotItem[]).map((q) => ({ ...q, type: 'question' as const }));
      const articles = (articleRows as HotItem[]).map((a) => ({ ...a, type: 'article' as const }));

      const combined = [...questions, ...articles]
        .sort((a, b) => b.heat - a.heat)
        .slice(0, limit);

      res.json({ items: combined });
    } catch (error) {
      console.error('获取热榜错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },
};
