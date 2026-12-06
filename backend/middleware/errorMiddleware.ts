import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/appError.ts';

interface DatabaseErrorLike extends Error {
  code?: string;
  errno?: number;
  errcode?: number;
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

  const dbErr = err as DatabaseErrorLike;

  // Duplicate email / unique constraint violation (MySQL & SQLite)
  if (
    dbErr.code === 'ER_DUP_ENTRY' ||
    dbErr.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
    (typeof dbErr.message === 'string' && dbErr.message.includes('UNIQUE constraint failed'))
  ) {
    res.status(409).json({
      success: false,
      message: 'A record with this email or unique value already exists.',
    });
    return;
  }

  // Foreign key violations
  if (
    dbErr.code === 'ER_NO_REFERENCED_ROW_2' ||
    dbErr.code === 'SQLITE_CONSTRAINT_FOREIGNKEY' ||
    (typeof dbErr.message === 'string' && dbErr.message.includes('FOREIGN KEY constraint failed'))
  ) {
    res.status(400).json({
      success: false,
      message: 'Referenced user or store record does not exist.',
    });
    return;
  }

  // Database connectivity failures
  if (
    dbErr.code === 'ECONNREFUSED' ||
    dbErr.code === 'PROTOCOL_CONNECTION_LOST' ||
    dbErr.code === 'ER_ACCESS_DENIED_ERROR'
  ) {
    console.error('Database connection failure:', err);
    res.status(503).json({
      success: false,
      message: 'Database service is temporarily unavailable. Please try again shortly.',
    });
    return;
  }

  // Malformed JSON payload
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      success: false,
      message: 'Invalid JSON request payload.',
    });
    return;
  }

  console.error('Unhandled API error:', err);
  res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred. Please try again.',
  });
}
