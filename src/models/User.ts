import { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '../config/database';

export interface User {
  id?: number;
  username: string;
  email: string;
  password: string;
  avatar?: string;
  points: number;
  created_at?: string;
}

export const UserModel = {
  async create(user: User): Promise<number> {
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO users (username, email, password, avatar, points) VALUES (?, ?, ?, ?, ?)',
      [user.username, user.email, user.password, user.avatar || null, user.points || 0]
    );
    return result.insertId;
  },

  async findById(id: number): Promise<User | null> {
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT id, username, email, avatar, points, created_at FROM users WHERE id = ?',
      [id]
    );
    return (rows as User[])[0] || null;
  },

  async findByEmail(email: string): Promise<User | null> {
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    return (rows as User[])[0] || null;
  },

  async findByUsername(username: string): Promise<User | null> {
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT * FROM users WHERE username = ?',
      [username]
    );
    return (rows as User[])[0] || null;
  },

  async updatePoints(userId: number, points: number): Promise<void> {
    await pool.execute(
      'UPDATE users SET points = points + ? WHERE id = ?',
      [points, userId]
    );
  },
};
