import type { Request, Response, NextFunction } from 'express';
import { verifyAuthToken } from '../utils/jwt.ts';
import type { UserRole } from '../utils/jwt.ts';
import { findUserById } from '../models/userModel.ts';
import { AppError } from '../utils/appError.ts';

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  address: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
  authToken?: string;
}

export async function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required. Please log in.', 401);
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Authentication token is missing.', 401);
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch {
      throw new AppError('Invalid or expired session. Please log in again.', 401);
    }

    const user = await findUserById(decoded.userId);
    if (!user) {
      throw new AppError('Account no longer exists. Please log in again.', 401);
    }

    req.user = user;
    req.authToken = token;
    next();
  } catch (error) {
    next(error);
  }
}

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError('Access forbidden. You do not have permission to access this resource.', 403));
      return;
    }
    next();
  };
}
