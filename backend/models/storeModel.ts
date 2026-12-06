import { db } from '../config/db.ts';
import type { SqlParam } from '../config/db.ts';

export interface StoreWithStats {
  id: number;
  name: string;
  email: string;
  address: string;
  owner_id: number | null;
  owner_name: string | null;
  owner_email: string | null;
  overall_rating: number;
  total_ratings: number;
  user_rating: number | null;
  created_at: string;
  updated_at: string;
}

export interface StoreFilters {
  name?: string;
  email?: string;
  address?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: string;
}

const STORE_SORT_MAP: Record<string, string> = {
  name: 's.name',
  email: 's.email',
  address: 's.address',
  overall_rating: 'overall_rating',
  rating: 'overall_rating',
  total_ratings: 'total_ratings',
  user_rating: 'user_rating',
  created_at: 's.created_at',
};

export async function findStoreById(id: number): Promise<StoreWithStats | null> {
  const rows = await db.query<StoreWithStats>(
    `
    SELECT
      s.id,
      s.name,
      s.email,
      s.address,
      s.owner_id,
      o.name AS owner_name,
      o.email AS owner_email,
      COALESCE(ROUND(AVG(r.rating), 2), 0) AS overall_rating,
      COUNT(r.id) AS total_ratings,
      NULL AS user_rating,
      s.created_at,
      s.updated_at
    FROM stores s
    LEFT JOIN users o ON o.id = s.owner_id
    LEFT JOIN ratings r ON r.store_id = s.id
    WHERE s.id = ?
    GROUP BY s.id, s.name, s.email, s.address, s.owner_id, o.name, o.email, s.created_at, s.updated_at
    LIMIT 1
    `,
    [id]
  );
  if (!rows[0]) return null;
  return {
    ...rows[0],
    overall_rating: Number(rows[0].overall_rating || 0),
    total_ratings: Number(rows[0].total_ratings || 0),
    user_rating: rows[0].user_rating !== null ? Number(rows[0].user_rating) : null,
  };
}

export async function findStoreByEmail(email: string): Promise<{ id: number } | null> {
  const rows = await db.query<{ id: number }>(
    'SELECT id FROM stores WHERE LOWER(email) = LOWER(?) LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

export async function createStoreRecord(input: {
  name: string;
  email: string;
  address: string;
  ownerId: number | null;
}): Promise<StoreWithStats> {
  const result = await db.execute(
    'INSERT INTO stores (name, email, address, owner_id) VALUES (?, ?, ?, ?)',
    [input.name, input.email, input.address, input.ownerId]
  );
  const created = await findStoreById(result.insertId);
  if (!created) {
    throw new Error('Failed to load created store record.');
  }
  return created;
}

export async function listStores(
  filters: StoreFilters,
  currentUserId?: number
): Promise<StoreWithStats[]> {
  const conditions: string[] = [];
  const params: SqlParam[] = [];

  const selectUserRating = currentUserId
    ? '(SELECT ur.rating FROM ratings ur WHERE ur.store_id = s.id AND ur.user_id = ? LIMIT 1) AS user_rating'
    : 'NULL AS user_rating';

  if (currentUserId) {
    params.push(currentUserId);
  }

  if (filters.name && filters.name.trim() !== '') {
    conditions.push('LOWER(s.name) LIKE LOWER(?)');
    params.push(`%${filters.name.trim()}%`);
  }
  if (filters.email && filters.email.trim() !== '') {
    conditions.push('LOWER(s.email) LIKE LOWER(?)');
    params.push(`%${filters.email.trim()}%`);
  }
  if (filters.address && filters.address.trim() !== '') {
    conditions.push('LOWER(s.address) LIKE LOWER(?)');
    params.push(`%${filters.address.trim()}%`);
  }
  if (filters.search && filters.search.trim() !== '') {
    const q = `%${filters.search.trim()}%`;
    conditions.push('(LOWER(s.name) LIKE LOWER(?) OR LOWER(s.address) LIKE LOWER(?) OR LOWER(s.email) LIKE LOWER(?))');
    params.push(q, q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sortCol = STORE_SORT_MAP[filters.sortBy || ''] || 's.created_at';
  const sortOrder = filters.sortOrder?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  const sql = `
    SELECT
      s.id,
      s.name,
      s.email,
      s.address,
      s.owner_id,
      o.name AS owner_name,
      o.email AS owner_email,
      COALESCE(ROUND(AVG(r.rating), 2), 0) AS overall_rating,
      COUNT(r.id) AS total_ratings,
      ${selectUserRating},
      s.created_at,
      s.updated_at
    FROM stores s
    LEFT JOIN users o ON o.id = s.owner_id
    LEFT JOIN ratings r ON r.store_id = s.id
    ${whereClause}
    GROUP BY s.id, s.name, s.email, s.address, s.owner_id, o.name, o.email, s.created_at, s.updated_at
    ORDER BY ${sortCol} ${sortOrder}, s.id ASC
  `;

  const rows = await db.query<StoreWithStats>(sql, params);
  return rows.map((row) => ({
    ...row,
    overall_rating: Number(row.overall_rating || 0),
    total_ratings: Number(row.total_ratings || 0),
    user_rating: row.user_rating !== null && row.user_rating !== undefined ? Number(row.user_rating) : null,
  }));
}

export async function findStoresByOwnerId(ownerId: number): Promise<StoreWithStats[]> {
  const rows = await db.query<StoreWithStats>(
    `
    SELECT
      s.id,
      s.name,
      s.email,
      s.address,
      s.owner_id,
      o.name AS owner_name,
      o.email AS owner_email,
      COALESCE(ROUND(AVG(r.rating), 2), 0) AS overall_rating,
      COUNT(r.id) AS total_ratings,
      NULL AS user_rating,
      s.created_at,
      s.updated_at
    FROM stores s
    LEFT JOIN users o ON o.id = s.owner_id
    LEFT JOIN ratings r ON r.store_id = s.id
    WHERE s.owner_id = ?
    GROUP BY s.id, s.name, s.email, s.address, s.owner_id, o.name, o.email, s.created_at, s.updated_at
    ORDER BY s.name ASC
    `,
    [ownerId]
  );

  return rows.map((row) => ({
    ...row,
    overall_rating: Number(row.overall_rating || 0),
    total_ratings: Number(row.total_ratings || 0),
    user_rating: null,
  }));
}

export async function countTotalStores(): Promise<number> {
  const rows = await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM stores');
  return Number(rows[0]?.count || 0);
}
