import { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '../config/database';

export interface Vote {
  id?: number;
  user_id: number;
  target_type: 'question' | 'answer' | 'article';
  target_id: number;
  created_at?: string;
}

export const VoteModel = {
  async create(vote: Vote): Promise<number> {
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO votes (user_id, target_type, target_id) VALUES (?, ?, ?)',
      [vote.user_id, vote.target_type, vote.target_id]
    );
    return result.insertId;
  },

  async delete(userId: number, targetType: string, targetId: number): Promise<void> {
    await pool.execute(
      'DELETE FROM votes WHERE user_id = ? AND target_type = ? AND target_id = ?',
      [userId, targetType, targetId]
    );
  },

  async exists(userId: number, targetType: string, targetId: number): Promise<boolean> {
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT id FROM votes WHERE user_id = ? AND target_type = ? AND target_id = ?',
      [userId, targetType, targetId]
    );
    return rows.length > 0;
  },

  async findByUserAndTargets(userId: number, targetType: string, targetIds: number[]): Promise<number[]> {
    if (targetIds.length === 0) return [];

    const placeholders = targetIds.map(() => '?').join(',');
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT target_id FROM votes WHERE user_id = ? AND target_type = ? AND target_id IN (${placeholders})`,
      [userId, targetType, ...targetIds]
    );
    return rows.map((row) => row.target_id as number);
  },
};
