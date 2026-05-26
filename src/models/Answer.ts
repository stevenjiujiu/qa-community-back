import { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '../config/database';

export interface Answer {
  id?: number;
  content: string;
  question_id: number;
  author_id: number;
  votes?: number;
  is_accepted?: boolean;
  created_at?: string;
  updated_at?: string;
  author_name?: string;
  author_avatar?: string;
  is_voted?: boolean;
}

export const AnswerModel = {
  async create(answer: Answer): Promise<number> {
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO answers (content, question_id, author_id, votes, is_accepted) VALUES (?, ?, ?, 0, 0)',
      [answer.content, answer.question_id, answer.author_id]
    );
    return result.insertId;
  },

  async findByQuestionId(questionId: number, sortBy: string = 'votes', userId?: number): Promise<Answer[]> {
    let orderBy = 'a.votes DESC, a.created_at ASC';
    if (sortBy === 'newest') {
      orderBy = 'a.created_at DESC';
    } else if (sortBy === 'oldest') {
      orderBy = 'a.created_at ASC';
    }

    const voteJoin = userId
      ? `LEFT JOIN votes v ON v.target_type = 'answer' AND v.target_id = a.id AND v.user_id = ${userId}`
      : '';
    const voteSelect = userId
      ? ', (v.id IS NOT NULL) as is_voted'
      : ', FALSE as is_voted';

    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT a.*, u.username as author_name, u.avatar as author_avatar${voteSelect}
       FROM answers a
       LEFT JOIN users u ON a.author_id = u.id
       ${voteJoin}
       WHERE a.question_id = ?
       ORDER BY ${orderBy}`,
      [questionId]
    );
    return (rows as Answer[]).map((a) => ({
      ...a,
      is_voted: Boolean(a.is_voted),
    }));
  },

  async findById(id: number, userId?: number): Promise<Answer | null> {
    const voteJoin = userId
      ? `LEFT JOIN votes v ON v.target_type = 'answer' AND v.target_id = a.id AND v.user_id = ${userId}`
      : '';
    const voteSelect = userId
      ? ', (v.id IS NOT NULL) as is_voted'
      : ', FALSE as is_voted';

    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT a.*, u.username as author_name, u.avatar as author_avatar${voteSelect}
       FROM answers a
       LEFT JOIN users u ON a.author_id = u.id
       ${voteJoin}
       WHERE a.id = ?`,
      [id]
    );
    const answer = (rows as Answer[])[0] || null;
    if (answer) {
      answer.is_voted = Boolean(answer.is_voted);
    }
    return answer;
  },

  async accept(id: number): Promise<void> {
    await pool.execute(
      'UPDATE answers SET is_accepted = 1 WHERE id = ?',
      [id]
    );
  },

  async incrementVotes(answerId: number): Promise<void> {
    await pool.execute(
      'UPDATE answers SET votes = votes + 1 WHERE id = ?',
      [answerId]
    );
  },

  async decrementVotes(answerId: number): Promise<void> {
    await pool.execute(
      'UPDATE answers SET votes = GREATEST(votes - 1, 0) WHERE id = ?',
      [answerId]
    );
  },
};
