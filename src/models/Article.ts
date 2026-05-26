import { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '../config/database';

export interface Article {
  id?: number;
  title: string;
  content: string;
  summary?: string;
  tags?: string;
  author_id: number;
  views?: number;
  votes?: number;
  is_published?: boolean;
  created_at?: string;
  updated_at?: string;
  author_name?: string;
  author_avatar?: string;
  is_voted?: boolean;
}

export const ArticleModel = {
  async create(article: Article): Promise<number> {
    const tagsValue = article.tags || '[]';
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO articles (title, content, summary, tags, author_id, views, votes, is_published) VALUES (?, ?, ?, ?, ?, 0, 0, ?)',
      [article.title, article.content, article.summary || null, tagsValue, article.author_id, article.is_published ?? 1]
    );
    return result.insertId;
  },

  async findAll(page: number = 1, pageSize: number = 10, userId?: number): Promise<{ articles: Article[]; total: number }> {
    const offset = (page - 1) * pageSize;

    const [countResult] = await pool.execute<RowDataPacket[]>(
      'SELECT COUNT(*) as total FROM articles WHERE is_published = 1'
    );
    const total = countResult[0].total;

    const voteJoin = userId
      ? `LEFT JOIN votes v ON v.target_type = 'article' AND v.target_id = a.id AND v.user_id = ${userId}`
      : '';
    const voteSelect = userId
      ? ', (v.id IS NOT NULL) as is_voted'
      : ', FALSE as is_voted';

    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT a.*, u.username as author_name, u.avatar as author_avatar${voteSelect}
       FROM articles a
       LEFT JOIN users u ON a.author_id = u.id
       ${voteJoin}
       WHERE a.is_published = 1
       ORDER BY a.created_at DESC
       LIMIT ${Number(pageSize)} OFFSET ${Number(offset)}`
    );
    const articles = (rows as Article[]).map((a) => ({
      ...a,
      is_voted: Boolean(a.is_voted),
    }));
    return { articles, total };
  },

  async findById(id: number, userId?: number): Promise<Article | null> {
    await pool.execute(
      'UPDATE articles SET views = views + 1 WHERE id = ?',
      [id]
    );

    const voteJoin = userId
      ? `LEFT JOIN votes v ON v.target_type = 'article' AND v.target_id = a.id AND v.user_id = ${userId}`
      : '';
    const voteSelect = userId
      ? ', (v.id IS NOT NULL) as is_voted'
      : ', FALSE as is_voted';

    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT a.*, u.username as author_name, u.avatar as author_avatar${voteSelect}
       FROM articles a
       LEFT JOIN users u ON a.author_id = u.id
       ${voteJoin}
       WHERE a.id = ?`,
      [id]
    );
    const article = (rows as Article[])[0] || null;
    if (article) {
      article.is_voted = Boolean(article.is_voted);
    }
    return article;
  },

  async findByAuthor(authorId: number, page: number = 1, pageSize: number = 10): Promise<{ articles: Article[]; total: number }> {
    const offset = (page - 1) * pageSize;

    const [countResult] = await pool.execute<RowDataPacket[]>(
      'SELECT COUNT(*) as total FROM articles WHERE author_id = ?',
      [authorId]
    );
    const total = countResult[0].total;

    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT a.*, u.username as author_name, u.avatar as author_avatar
       FROM articles a
       LEFT JOIN users u ON a.author_id = u.id
       WHERE a.author_id = ?
       ORDER BY a.created_at DESC
       LIMIT ${Number(pageSize)} OFFSET ${Number(offset)}`,
      [authorId]
    );
    return { articles: rows as Article[], total };
  },

  async update(id: number, article: Partial<Article>): Promise<void> {
    const fields: string[] = [];
    const values: (string | number | boolean | null)[] = [];

    if (article.title !== undefined) { fields.push('title = ?'); values.push(article.title); }
    if (article.content !== undefined) { fields.push('content = ?'); values.push(article.content); }
    if (article.summary !== undefined) { fields.push('summary = ?'); values.push(article.summary); }
    if (article.tags !== undefined) { fields.push('tags = ?'); values.push(article.tags); }
    if (article.is_published !== undefined) { fields.push('is_published = ?'); values.push(article.is_published ? 1 : 0); }

    if (fields.length === 0) return;

    values.push(id);
    await pool.execute(
      `UPDATE articles SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
  },

  async delete(id: number): Promise<void> {
    await pool.execute('DELETE FROM articles WHERE id = ?', [id]);
  },

  async incrementVotes(articleId: number): Promise<void> {
    await pool.execute(
      'UPDATE articles SET votes = votes + 1 WHERE id = ?',
      [articleId]
    );
  },

  async decrementVotes(articleId: number): Promise<void> {
    await pool.execute(
      'UPDATE articles SET votes = GREATEST(votes - 1, 0) WHERE id = ?',
      [articleId]
    );
  },

  async search(keyword: string, page: number = 1, pageSize: number = 10): Promise<{ articles: Article[]; total: number }> {
    const offset = (page - 1) * pageSize;

    const [countResult] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) as total FROM articles WHERE is_published = 1 AND MATCH(title, content) AGAINST(? IN BOOLEAN MODE)`,
      [keyword]
    );
    const total = countResult[0].total;

    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT a.*, u.username as author_name, u.avatar as author_avatar
       FROM articles a
       LEFT JOIN users u ON a.author_id = u.id
       WHERE a.is_published = 1 AND MATCH(a.title, a.content) AGAINST(? IN BOOLEAN MODE)
       ORDER BY a.created_at DESC
       LIMIT ${Number(pageSize)} OFFSET ${Number(offset)}`,
      [keyword]
    );
    return { articles: rows as Article[], total };
  },
};
