import type { Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import {
  countUsersStats,
  createUserRecord,
  findUserByEmail,
  findUserById,
  listStoreOwners,
  listUsers,
} from '../models/userModel.ts';
import {
  countTotalStores,
  createStoreRecord,
  findStoreByEmail,
  findStoresByOwnerId,
  listStores,
} from '../models/storeModel.ts';
import { countTotalRatings, getRatingsForOwner } from '../models/ratingModel.ts';
import { AppError } from '../utils/appError.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import type { UserRole } from '../utils/jwt.ts';

const BCRYPT_ROUNDS = 10;

export async function getDashboardStats(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [userStats, totalStores, totalRatings] = await Promise.all([
      countUsersStats(),
      countTotalStores(),
      countTotalRatings(),
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalUsers: userStats.totalUsers,
        totalStores,
        totalRatings,
        roleBreakdown: {
          admin: userStats.adminCount,
          user: userStats.userCount,
          store_owner: userStats.storeOwnerCount,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function createUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const name = String(req.body.name).trim();
    const email = String(req.body.email).trim().toLowerCase();
    const password = String(req.body.password);
    const address = String(req.body.address).trim();
    const role = String(req.body.role).trim() as UserRole;

    const existing = await findUserByEmail(email);
    if (existing) {
      throw new AppError('A user with this email address already exists.', 409, [
        { field: 'email', message: 'Email address is already in use.' },
      ]);
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await createUserRecord({
      name,
      email,
      passwordHash,
      address,
      role,
    });

    res.status(201).json({
      success: true,
      message: 'User account created successfully.',
      data: { user },
    });
  } catch (error) {
    next(error);
  }
}

export async function getUsers(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const users = await listUsers({
      name: typeof req.query.name === 'string' ? req.query.name : undefined,
      email: typeof req.query.email === 'string' ? req.query.email : undefined,
      address: typeof req.query.address === 'string' ? req.query.address : undefined,
      role: typeof req.query.role === 'string' ? req.query.role : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
      sortOrder: typeof req.query.sortOrder === 'string' ? req.query.sortOrder : undefined,
    });

    res.status(200).json({
      success: true,
      data: { users },
    });
  } catch (error) {
    next(error);
  }
}

export async function getUserDetails(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = Number(req.params.id);
    const user = await findUserById(userId);
    if (!user) {
      throw new AppError('User not found.', 404);
    }

    let ownerStores: Awaited<ReturnType<typeof findStoresByOwnerId>> = [];
    let ownerRatings: Awaited<ReturnType<typeof getRatingsForOwner>> = [];

    if (user.role === 'store_owner') {
      [ownerStores, ownerRatings] = await Promise.all([
        findStoresByOwnerId(user.id),
        getRatingsForOwner(user.id, {}),
      ]);
    }

    res.status(200).json({
      success: true,
      data: {
        user,
        ...(user.role === 'store_owner'
          ? {
              stores: ownerStores,
              submittedRatings: ownerRatings,
            }
          : {}),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getStoreOwners(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const owners = await listStoreOwners();
    res.status(200).json({
      success: true,
      data: { owners },
    });
  } catch (error) {
    next(error);
  }
}

export async function createStore(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const name = String(req.body.name).trim();
    const email = String(req.body.email).trim().toLowerCase();
    const address = String(req.body.address).trim();
    const rawOwnerId = req.body.ownerId;
    const ownerId =
      rawOwnerId !== undefined && rawOwnerId !== null && rawOwnerId !== ''
        ? Number(rawOwnerId)
        : null;

    const existingStore = await findStoreByEmail(email);
    if (existingStore) {
      throw new AppError('A store with this email address already exists.', 409, [
        { field: 'email', message: 'Store email address is already registered.' },
      ]);
    }

    if (ownerId !== null) {
      const owner = await findUserById(ownerId);
      if (!owner) {
        throw new AppError('Selected store owner does not exist.', 404, [
          { field: 'ownerId', message: 'Selected store owner was not found.' },
        ]);
      }
      if (owner.role !== 'store_owner') {
        throw new AppError('Assigned user must have the Store Owner role.', 400, [
          { field: 'ownerId', message: 'Selected user does not have the Store Owner role.' },
        ]);
      }
    }

    const store = await createStoreRecord({
      name,
      email,
      address,
      ownerId,
    });

    res.status(201).json({
      success: true,
      message: 'Store registered successfully.',
      data: { store },
    });
  } catch (error) {
    next(error);
  }
}

export async function getStores(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const stores = await listStores({
      name: typeof req.query.name === 'string' ? req.query.name : undefined,
      email: typeof req.query.email === 'string' ? req.query.email : undefined,
      address: typeof req.query.address === 'string' ? req.query.address : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
      sortOrder: typeof req.query.sortOrder === 'string' ? req.query.sortOrder : undefined,
    });

    res.status(200).json({
      success: true,
      data: { stores },
    });
  } catch (error) {
    next(error);
  }
}
