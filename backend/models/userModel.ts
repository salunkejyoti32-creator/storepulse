import { db } from '../config/db.ts';
import type { SqlParam } from '../config/db.ts';
import type { UserRole } from '../utils/jwt.ts';

export interface SafeUser {
  id: number;
  name: string;
  email: string;
  address: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface UserWithPassword extends SafeUser {
  password: string;
}

export interface UserFilters {
  name?: string;
  email?: string;
  address?: string;
  role?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: string;
}

const SORT_COLUMN_MAP: Record<string, string> = {
  name: 'u.name',
  email: 'u.email',
  address: 'u.address',
  role: 'u.role',
  created_at: 'u.created_at',
};

export async function findUserById(id: number): Promise<SafeUser | null> {
  const rows = await db.query<SafeUser>(
    'SELECT id, name, email, address, role, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

export async function findUserByEmail(email: string): Promise<SafeUser | null> {
  const rows = await db.query<SafeUser>(
    'SELECT id, name, email, address, role, created_at, updated_at FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

export async function findUserWithPasswordByEmail(email: string): Promise<UserWithPassword | null> {
  const rows = await db.query<UserWithPassword>(
    'SELECT id, name, email, password, address, role, created_at, updated_at FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

export async function findUserWithPasswordById(id: number): Promise<UserWithPassword | null> {
  const rows = await db.query<UserWithPassword>(
    'SELECT id, name, email, password, address, role, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

export async function createUserRecord(input: {
  name: string;
  email: string;
  passwordHash: string;
  address: string;
  role: UserRole;
}): Promise<SafeUser> {
  const result = await db.execute(
    'INSERT INTO users (name, email, password, address, role) VALUES (?, ?, ?, ?, ?)',
    [input.name, input.email, input.passwordHash, input.address, input.role]
  );
  const created = await findUserById(result.insertId);
  if (!created) {
    throw new Error('Failed to load created user record.');
  }
  return created;
}

export async function updateUserPassword(id: number, passwordHash: string): Promise<void> {
  await db.execute(
    'UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?',
    [passwordHash, id]
  );
}

export async function listUsers(filters: UserFilters): Promise<SafeUser[]> {
  const conditions: string[] = [];
  const params: SqlParam[] = [];

  if (filters.name && filters.name.trim() !== '') {
    conditions.push('LOWER(u.name) LIKE LOWER(?)');
    params.push(`%${filters.name.trim()}%`);
  }
  if (filters.email && filters.email.trim() !== '') {
    conditions.push('LOWER(u.email) LIKE LOWER(?)');
    params.push(`%${filters.email.trim()}%`);
  }
  if (filters.address && filters.address.trim() !== '') {
    conditions.push('LOWER(u.address) LIKE LOWER(?)');
    params.push(`%${filters.address.trim()}%`);
  }
  if (filters.role && ['admin', 'user', 'store_owner'].includes(filters.role.trim())) {
    conditions.push('u.role = ?');
    params.push(filters.role.trim());
  }
  if (filters.search && filters.search.trim() !== '') {
    const q = `%${filters.search.trim()}%`;
    conditions.push('(LOWER(u.name) LIKE LOWER(?) OR LOWER(u.email) LIKE LOWER(?) OR LOWER(u.address) LIKE LOWER(?))');
    params.push(q, q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sortCol = SORT_COLUMN_MAP[filters.sortBy || ''] || 'u.created_at';
  const sortOrder = filters.sortOrder?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  const sql = `
    SELECT u.id, u.name, u.email, u.address, u.role, u.created_at, u.updated_at
    FROM users u
    ${whereClause}
    ORDER BY ${sortCol} ${sortOrder}, u.id ASC
  `;

  return db.query<SafeUser>(sql, params);
}

export async function listStoreOwners(): Promise<Array<{ id: number; name: string; email: string }>> {
  return db.query<{ id: number; name: string; email: string }>(
    "SELECT id, name, email FROM users WHERE role = 'store_owner' ORDER BY name ASC"
  );
}

export async function countUsersStats(): Promise<{
  totalUsers: number;
  adminCount: number;
  userCount: number;
  storeOwnerCount: number;
}> {
  const rows = await db.query<{
    totalUsers: number;
    adminCount: number;
    userCount: number;
    storeOwnerCount: number;
  }>(`
    SELECT
      COUNT(*) AS totalUsers,
      COALESCE(SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END), 0) AS adminCount,
      COALESCE(SUM(CASE WHEN role = 'user' THEN 1 ELSE 0 END), 0) AS userCount,
      COALESCE(SUM(CASE WHEN role = 'store_owner' THEN 1 ELSE 0 END), 0) AS storeOwnerCount
    FROM users
  `);
  return {
    totalUsers: Number(rows[0]?.totalUsers || 0),
    adminCount: Number(rows[0]?.adminCount || 0),
    userCount: Number(rows[0]?.userCount || 0),
    storeOwnerCount: Number(rows[0]?.storeOwnerCount || 0),
  };
}
