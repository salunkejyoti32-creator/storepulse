import { db, withTransaction } from '../config/db.ts';
import type { SqlParam } from '../config/db.ts';
import { AppError } from '../utils/appError.ts';

export interface StoreRatingDetail {
  id: number;
  store_id: number;
  store_name: string;
  user_id: number;
  user_name: string;
  user_email: string;
  rating: number;
  created_at: string;
  updated_at: string;
}

const RATING_SORT_MAP: Record<string, string> = {
  user_name: 'u.name',
  user_email: 'u.email',
  store_name: 's.name',
  rating: 'r.rating',
  updated_at: 'r.updated_at',
};

export async function upsertUserRating(input: {
  userId: number;
  storeId: number;
  rating: number;
  requireExisting?: boolean;
}): Promise<{
  action: 'created' | 'updated';
  rating: number;
  storeId: number;
  overall_rating: number;
  total_ratings: number;
}> {
  return withTransaction(async (tx) => {
    const stores = await tx.query<{ id: number }>(
      'SELECT id FROM stores WHERE id = ? LIMIT 1',
      [input.storeId]
    );
    if (stores.length === 0) {
      throw new AppError('Store not found.', 404);
    }

    const existing = await tx.query<{ id: number; user_id: number }>(
      'SELECT id, user_id FROM ratings WHERE user_id = ? AND store_id = ? LIMIT 1',
      [input.userId, input.storeId]
    );

    let action: 'created' | 'updated' = 'created';

    if (existing.length > 0) {
      if (existing[0].user_id !== input.userId) {
        throw new AppError('You are not authorized to modify another user rating.', 403);
      }
      await tx.execute(
        'UPDATE ratings SET rating = ?, updated_at = NOW() WHERE id = ? AND user_id = ?',
        [input.rating, existing[0].id, input.userId]
      );
      action = 'updated';
    } else {
      if (input.requireExisting) {
        throw new AppError('No existing rating found for this store to update.', 404);
      }
      await tx.execute(
        'INSERT INTO ratings (user_id, store_id, rating) VALUES (?, ?, ?)',
        [input.userId, input.storeId, input.rating]
      );
      action = 'created';
    }

    const aggRows = await tx.query<{ overall_rating: number; total_ratings: number }>(
      'SELECT COALESCE(ROUND(AVG(rating), 2), 0) AS overall_rating, COUNT(id) AS total_ratings FROM ratings WHERE store_id = ?',
      [input.storeId]
    );

    return {
      action,
      rating: input.rating,
      storeId: input.storeId,
      overall_rating: Number(aggRows[0]?.overall_rating || 0),
      total_ratings: Number(aggRows[0]?.total_ratings || 0),
    };
  });
}

export async function getRatingsForOwner(
  ownerId: number,
  filters: { storeId?: number; search?: string; sortBy?: string; sortOrder?: string }
): Promise<StoreRatingDetail[]> {
  const conditions: string[] = ['s.owner_id = ?'];
  const params: SqlParam[] = [ownerId];

  if (filters.storeId) {
    conditions.push('s.id = ?');
    params.push(filters.storeId);
  }
  if (filters.search && filters.search.trim() !== '') {
    const q = `%${filters.search.trim()}%`;
    conditions.push('(LOWER(u.name) LIKE LOWER(?) OR LOWER(u.email) LIKE LOWER(?) OR LOWER(s.name) LIKE LOWER(?))');
    params.push(q, q, q);
  }

  const sortCol = RATING_SORT_MAP[filters.sortBy || ''] || 'r.updated_at';
  const sortOrder = filters.sortOrder?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  const sql = `
    SELECT
      r.id,
      r.store_id,
      s.name AS store_name,
      r.user_id,
      u.name AS user_name,
      u.email AS user_email,
      r.rating,
      r.created_at,
      r.updated_at
    FROM ratings r
    INNER JOIN stores s ON s.id = r.store_id
    INNER JOIN users u ON u.id = r.user_id
    WHERE ${conditions.join(' AND ')}
    ORDER BY ${sortCol} ${sortOrder}, r.id DESC
  `;

  const rows = await db.query<StoreRatingDetail>(sql, params);
  return rows.map((row) => ({
    ...row,
    rating: Number(row.rating),
  }));
}

export async function getOwnerAggregateSummary(ownerId: number, storeId?: number): Promise<{
  averageRating: number;
  totalRatings: number;
}> {
  const params: SqlParam[] = [ownerId];
  let storeFilter = '';
  if (storeId) {
    storeFilter = 'AND s.id = ?';
    params.push(storeId);
  }

  const rows = await db.query<{ averageRating: number; totalRatings: number }>(
    `
    SELECT
      COALESCE(ROUND(AVG(r.rating), 2), 0) AS averageRating,
      COUNT(r.id) AS totalRatings
    FROM stores s
    LEFT JOIN ratings r ON r.store_id = s.id
    WHERE s.owner_id = ? ${storeFilter}
    `,
    params
  );

  return {
    averageRating: Number(rows[0]?.averageRating || 0),
    totalRatings: Number(rows[0]?.totalRatings || 0),
  };
}

export async function countTotalRatings(): Promise<number> {
  const rows = await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM ratings');
  return Number(rows[0]?.count || 0);
}
