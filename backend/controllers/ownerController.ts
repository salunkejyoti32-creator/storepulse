import type { Response, NextFunction } from 'express';
import { findStoresByOwnerId } from '../models/storeModel.ts';
import { getOwnerAggregateSummary, getRatingsForOwner } from '../models/ratingModel.ts';
import { AppError } from '../utils/appError.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';

export async function getOwnerDashboard(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401);
    }

    const stores = await findStoresByOwnerId(req.user.id);

    let selectedStoreId: number | undefined;
    if (typeof req.query.storeId === 'string' && req.query.storeId.trim() !== '') {
      const parsedId = Number(req.query.storeId);
      if (!Number.isInteger(parsedId) || parsedId <= 0) {
        throw new AppError('Invalid store filter.', 400);
      }
      const ownsStore = stores.some((s) => s.id === parsedId);
      if (!ownsStore) {
        throw new AppError('Access forbidden. You can only view your own store ratings.', 403);
      }
      selectedStoreId = parsedId;
    }

    const [summary, ratings] = await Promise.all([
      getOwnerAggregateSummary(req.user.id, selectedStoreId),
      getRatingsForOwner(req.user.id, {
        storeId: selectedStoreId,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
        sortOrder: typeof req.query.sortOrder === 'string' ? req.query.sortOrder : undefined,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        stores,
        averageRating: summary.averageRating,
        totalRatings: summary.totalRatings,
        ratings,
      },
    });
  } catch (error) {
    next(error);
  }
}
