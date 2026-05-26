import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';

dotenv.config();

type JwtExpiresIn = jwt.SignOptions['expiresIn'];

interface Config {
  port: number;
  db: {
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
  };
  jwt: {
    secret: string;
    expiresIn: JwtExpiresIn;
  };
}

const config: Config = {
  port: parseInt(process.env.PORT || '3000', 10),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'qa_community',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'default_secret',
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as JwtExpiresIn,
  },
};

export default config;
