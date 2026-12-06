import type { Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import {
  createUserRecord,
  findUserByEmail,
  findUserWithPasswordByEmail,
  findUserWithPasswordById,
  updateUserPassword,
} from '../models/userModel.ts';
import { revokeAuthToken, signAuthToken } from '../utils/jwt.ts';
import { AppError } from '../utils/appError.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';

const BCRYPT_ROUNDS = 10;

export async function register(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const name = String(req.body.name).trim();
    const email = String(req.body.email).trim().toLowerCase();
    const password = String(req.body.password);
    const address = String(req.body.address).trim();

    const existing = await findUserByEmail(email);
    if (existing) {
      throw new AppError('An account with this email address already exists.', 409, [
        { field: 'email', message: 'This email address is already registered.' },
      ]);
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await createUserRecord({
      name,
      email,
      passwordHash,
      address,
      role: 'user',
    });

    const token = signAuthToken(user.id, user.role);

    res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      data: {
        token,
        user,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const email = String(req.body.email).trim().toLowerCase();
    const password = String(req.body.password);

    const userWithPassword = await findUserWithPasswordByEmail(email);
    if (!userWithPassword) {
      throw new AppError('Invalid email address or password.', 401);
    }

    const isMatch = await bcrypt.compare(password, userWithPassword.password);
    if (!isMatch) {
      throw new AppError('Invalid email address or password.', 401);
    }

    const token = signAuthToken(userWithPassword.id, userWithPassword.role);
    const { password: _omitted, ...safeUser } = userWithPassword;

    res.status(200).json({
      success: true,
      message: 'Signed in successfully.',
      data: {
        token,
        user: safeUser,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (req.authToken) {
      revokeAuthToken(req.authToken);
    }
    res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (error) {
    next(error);
  }
}

export async function getMe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401);
    }
    res.status(200).json({
      success: true,
      data: {
        user: req.user,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function updatePassword(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401);
    }

    const currentPassword = String(req.body.currentPassword);
    const newPassword = String(req.body.newPassword);

    if (currentPassword === newPassword) {
      throw new AppError('New password must be different from your current password.', 400, [
        { field: 'newPassword', message: 'Choose a password different from your current password.' },
      ]);
    }

    const userWithPassword = await findUserWithPasswordById(req.user.id);
    if (!userWithPassword) {
      throw new AppError('Account not found.', 404);
    }

    const isCurrentValid = await bcrypt.compare(currentPassword, userWithPassword.password);
    if (!isCurrentValid) {
      throw new AppError('Current password is incorrect.', 400, [
        { field: 'currentPassword', message: 'Current password is incorrect.' },
      ]);
    }

    const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await updateUserPassword(req.user.id, newHash);

    res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (error) {
    next(error);
  }
}
