import { Request, Response } from 'express';
import pool from '../config/database';
import { RowDataPacket } from 'mysql2';

export const TagController = {
  async getAllTags(req: Request, res: Response): Promise<void> {
    try {
      const [questionTags] = await pool.execute<RowDataPacket[]>(
        `SELECT DISTINCT JSON_UNQUOTE(JSON_EXTRACT(tags, CONCAT('$[', n.i, ']'))) as tag_name
         FROM questions
         CROSS JOIN (SELECT 0 AS i UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9) n
         WHERE tags IS NOT NULL AND JSON_UNQUOTE(JSON_EXTRACT(tags, CONCAT('$[', n.i, ']'))) IS NOT NULL`
      );

      const [articleTags] = await pool.execute<RowDataPacket[]>(
        `SELECT DISTINCT JSON_UNQUOTE(JSON_EXTRACT(tags, CONCAT('$[', n.i, ']'))) as tag_name
         FROM articles
         CROSS JOIN (SELECT 0 AS i UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9) n
         WHERE tags IS NOT NULL AND JSON_UNQUOTE(JSON_EXTRACT(tags, CONCAT('$[', n.i, ']'))) IS NOT NULL`
      );

      const tagMap = new Map<string, { name: string; questionCount: number; articleCount: number }>();

      for (const row of questionTags) {
        const names = row.tag_name as string;
        if (names) {
          names.split(',').forEach((name) => {
            const trimmed = name.trim();
            if (trimmed) {
              const existing = tagMap.get(trimmed);
              if (existing) {
                existing.questionCount += 1;
              } else {
                tagMap.set(trimmed, { name: trimmed, questionCount: 1, articleCount: 0 });
              }
            }
          });
        }
      }

      for (const row of articleTags) {
        const names = row.tag_name as string;
        if (names) {
          names.split(',').forEach((name) => {
            const trimmed = name.trim();
            if (trimmed) {
              const existing = tagMap.get(trimmed);
              if (existing) {
                existing.articleCount += 1;
              } else {
                tagMap.set(trimmed, { name: trimmed, questionCount: 0, articleCount: 1 });
              }
            }
          });
        }
      }

      const tags = Array.from(tagMap.values()).sort((a, b) =>
        (b.questionCount + b.articleCount) - (a.questionCount + a.articleCount)
      );

      res.json({ tags });
    } catch (error) {
      console.error('获取标签列表错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async searchByTag(req: Request, res: Response): Promise<void> {
    try {
      const tag = req.query.tag as string;
      if (!tag) {
        res.status(400).json({ message: '标签不能为空' });
        return;
      }

      const [questions] = await pool.execute<RowDataPacket[]>(
        `SELECT q.*, u.username as author_name
         FROM questions q
         LEFT JOIN users u ON q.author_id = u.id
         WHERE JSON_CONTAINS(tags, JSON_QUOTE(?), '$')`,
        [tag]
      );

      const [articles] = await pool.execute<RowDataPacket[]>(
        `SELECT a.*, u.username as author_name
         FROM articles a
         LEFT JOIN users u ON a.author_id = u.id
         WHERE JSON_CONTAINS(tags, JSON_QUOTE(?), '$')`,
        [tag]
      );

      res.json({
        tag,
        questions,
        articles,
      });
    } catch (error) {
      console.error('搜索标签错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },
};
