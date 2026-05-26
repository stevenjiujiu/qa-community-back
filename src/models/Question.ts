import { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '../config/database';

export interface Question {
  id?: number;
  title: string;
  content: string;
  tags?: string;
  author_id: number;
  views?: number;
  answers_count?: number;
  votes?: number;
  is_solved?: boolean;
  created_at?: string;
  updated_at?: string;
  author_name?: string;
  author_avatar?: string;
  is_voted?: boolean;
}

export const QuestionModel = {
  async create(question: Question): Promise<number> {
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO questions (title, content, tags, author_id, views, answers_count, votes, is_solved) VALUES (?, ?, ?, ?, 0, 0, 0, 0)',
      [question.title, question.content, question.tags || '[]', question.author_id]
    );
    return result.insertId;
  },

  async findAll(sortBy: string = 'newest', tag?: string, page: number = 1, pageSize: number = 10, userId?: number): Promise<{ questions: Question[]; total: number }> {
    const offset = (page - 1) * pageSize;

    let whereClause = '';
    const params: (string | number)[] = [];

    if (tag) {
      whereClause = 'WHERE JSON_CONTAINS(q.tags, ?)';
      params.push(JSON.stringify(tag));
    }

    let orderBy = 'q.created_at DESC';
    if (sortBy === 'hot') {
      orderBy = 'q.votes DESC, q.views DESC, q.created_at DESC';
    } else if (sortBy === 'unsolved') {
      whereClause += whereClause ? ' AND' : 'WHERE';
      whereClause += ' q.is_solved = 0';
      orderBy = 'q.created_at DESC';
    }

    const countQuery = `SELECT COUNT(*) as total FROM questions q ${whereClause}`;
    const [countResult] = await pool.execute<RowDataPacket[]>(countQuery, params);
    const total = countResult[0].total;

    const voteJoin = userId
      ? `LEFT JOIN votes v ON v.target_type = 'question' AND v.target_id = q.id AND v.user_id = ${userId}`
      : '';
    const voteSelect = userId
      ? ', (v.id IS NOT NULL) as is_voted'
      : ', FALSE as is_voted';

    const query = `
      SELECT q.*, u.username as author_name, u.avatar as author_avatar${voteSelect}
      FROM questions q
      LEFT JOIN users u ON q.author_id = u.id
      ${voteJoin}
      ${whereClause}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `;
    const [rows] = await pool.execute<RowDataPacket[]>(query, [...params, Number(pageSize), Number(offset)]);
    const questions = (rows as Question[]).map((q) => ({
      ...q,
      is_voted: Boolean(q.is_voted),
    }));
    return { questions, total };
  },

  async findById(id: number, userId?: number): Promise<Question | null> {
    await pool.execute(
      'UPDATE questions SET views = views + 1 WHERE id = ?',
      [id]
    );

    const voteJoin = userId
      ? `LEFT JOIN votes v ON v.target_type = 'question' AND v.target_id = q.id AND v.user_id = ${userId}`
      : '';
    const voteSelect = userId
      ? ', (v.id IS NOT NULL) as is_voted'
      : ', FALSE as is_voted';

    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT q.*, u.username as author_name, u.avatar as author_avatar${voteSelect}
       FROM questions q
       LEFT JOIN users u ON q.author_id = u.id
       ${voteJoin}
       WHERE q.id = ?`,
      [id]
    );
    const question = (rows as Question[])[0] || null;
    if (question) {
      question.is_voted = Boolean(question.is_voted);
    }
    return question;
  },

  async updateAnswersCount(questionId: number): Promise<void> {
    await pool.execute(
      'UPDATE questions SET answers_count = (SELECT COUNT(*) FROM answers WHERE question_id = ?) WHERE id = ?',
      [questionId, questionId]
    );
  },

  async incrementVotes(questionId: number): Promise<void> {
    await pool.execute(
      'UPDATE questions SET votes = votes + 1 WHERE id = ?',
      [questionId]
    );
  },

  async decrementVotes(questionId: number): Promise<void> {
    await pool.execute(
      'UPDATE questions SET votes = GREATEST(votes - 1, 0) WHERE id = ?',
      [questionId]
    );
  },

  async findByIdBasic(id: number): Promise<Question | null> {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT q.*, u.username as author_name, u.avatar as author_avatar
       FROM questions q
       LEFT JOIN users u ON q.author_id = u.id
       WHERE q.id = ?`,
      [id]
    );
    return (rows as Question[])[0] || null;
  },

  async findByAuthor(authorId: number, page: number = 1, pageSize: number = 10): Promise<{ questions: Question[]; total: number }> {
    const offset = (page - 1) * pageSize;

    const [countResult] = await pool.execute<RowDataPacket[]>(
      'SELECT COUNT(*) as total FROM questions WHERE author_id = ?',
      [authorId]
    );
    const total = countResult[0].total;

    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT q.*, u.username as author_name, u.avatar as author_avatar
       FROM questions q
       LEFT JOIN users u ON q.author_id = u.id
       WHERE q.author_id = ?
       ORDER BY q.created_at DESC
       LIMIT ${Number(pageSize)} OFFSET ${Number(offset)}`,
      [authorId]
    );
    return { questions: rows as Question[], total };
  },

  async search(keyword: string, page: number = 1, pageSize: number = 10, userId?: number): Promise<{ questions: Question[]; total: number }> {
    const offset = (page - 1) * pageSize;

    const [countResult] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) as total FROM questions WHERE MATCH(title, content) AGAINST(? IN BOOLEAN MODE)`,
      [keyword]
    );
    const total = countResult[0].total;

    const voteJoin = userId
      ? `LEFT JOIN votes v ON v.target_type = 'question' AND v.target_id = q.id AND v.user_id = ${userId}`
      : '';
    const voteSelect = userId
      ? ', (v.id IS NOT NULL) as is_voted'
      : ', FALSE as is_voted';

    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT q.*, u.username as author_name, u.avatar as author_avatar${voteSelect}
       FROM questions q
       LEFT JOIN users u ON q.author_id = u.id
       ${voteJoin}
       WHERE MATCH(q.title, q.content) AGAINST(? IN BOOLEAN MODE)
       ORDER BY q.created_at DESC
       LIMIT ? OFFSET ?`,
      [keyword, Number(pageSize), Number(offset)]
    );
    const questions = (rows as Question[]).map((q) => ({
      ...q,
      is_voted: Boolean(q.is_voted),
    }));
    return { questions, total };
  },

  async markSolved(questionId: number): Promise<void> {
    await pool.execute(
      'UPDATE questions SET is_solved = 1 WHERE id = ?',
      [questionId]
    );
  },
};
