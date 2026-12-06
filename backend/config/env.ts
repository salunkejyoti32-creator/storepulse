import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const runtimeJwtFallback = crypto.randomBytes(32).toString('hex');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3000,
  appUrl: process.env.APP_URL || '',
  corsOrigin: process.env.CORS_ORIGIN || '',
  jwtSecret: process.env.JWT_SECRET && process.env.JWT_SECRET.trim() !== ''
    ? process.env.JWT_SECRET
    : runtimeJwtFallback,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  db: {
    host: (process.env.DB_HOST || '').trim(),
    port: Number(process.env.DB_PORT) || 3306,
    user: (process.env.DB_USER || '').trim(),
    password: process.env.DB_PASSWORD || '',
    database: (process.env.DB_NAME || 'store_rating_system').trim(),
  },
};
