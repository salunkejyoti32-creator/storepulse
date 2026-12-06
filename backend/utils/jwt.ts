import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.ts';

export type UserRole = 'admin' | 'user' | 'store_owner';

export interface JwtPayload {
  userId: number;
  role: UserRole;
  jti: string;
  iat?: number;
  exp?: number;
}

const revokedTokens = new Map<string, number>();

function pruneRevokedTokens(): void {
  const nowSec = Math.floor(Date.now() / 1000);
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp > 0 && exp < nowSec) {
      revokedTokens.delete(jti);
    }
  }
}

export function signAuthToken(userId: number, role: UserRole): string {
  const jti = crypto.randomUUID();
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign({ userId, role, jti }, env.jwtSecret, options);
}

export function verifyAuthToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, env.jwtSecret) as JwtPayload;
  if (decoded.jti && revokedTokens.has(decoded.jti)) {
    throw new Error('Token has been revoked');
  }
  return decoded;
}

export function revokeAuthToken(token: string): void {
  try {
    const decoded = jwt.decode(token) as JwtPayload | null;
    if (decoded && decoded.jti) {
      revokedTokens.set(decoded.jti, decoded.exp || 0);
      pruneRevokedTokens();
    }
  } catch {
    // Ignore malformed token on logout
  }
}
