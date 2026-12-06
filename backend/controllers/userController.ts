import type { Response, NextFunction } from 'express';
import { listStores } from '../models/storeModel.ts';
import { upsertUserRating } from '../models/ratingModel.ts';
import { AppError } from '../utils/appError.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';

export async function getStoresForUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401);
    }

    const stores = await listStores(
      {
        name: typeof req.query.name === 'string' ? req.query.name : undefined,
        address: typeof req.query.address === 'string' ? req.query.address : undefined,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
        sortOrder: typeof req.query.sortOrder === 'string' ? req.query.sortOrder : undefined,
      },
      req.user.id
    );

    res.status(200).json({
      success: true,
      data: { stores },
    });
  } catch (error) {
    next(error);
  }
}

export async function submitRating(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401);
    }

    const storeId = Number(req.body.storeId);
    const rating = Number(req.body.rating);

    const result = await upsertUserRating({
      userId: req.user.id,
      storeId,
      rating,
      requireExisting: false,
    });

    res.status(result.action === 'created' ? 201 : 200).json({
      success: true,
      message:
        result.action === 'created'
          ? 'Rating submitted successfully.'
          : 'Existing rating updated successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateRating(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401);
    }

    const storeId = Number(req.body.storeId);
    const rating = Number(req.body.rating);

    const result = await upsertUserRating({
      userId: req.user.id,
      storeId,
      rating,
      requireExisting: true,
    });

    res.status(200).json({
      success: true,
      message: 'Rating updated successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
