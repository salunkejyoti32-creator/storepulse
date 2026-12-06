import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import mysql from 'mysql2/promise';
import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import bcrypt from 'bcrypt';
import { env } from './env.ts';

export type SqlParam = string | number | null;

export interface QueryExecutor {
  query<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T[]>;
  execute(sql: string, params?: SqlParam[]): Promise<{ insertId: number; affectedRows: number }>;
}

const useMySql = Boolean(env.db.host && env.db.user && env.db.database);

let mysqlPool: Pool | null = null;
let sqliteDb: DatabaseSync | null = null;
let sqliteInitialized = false;

function getMySqlPool(): Pool {
  if (!mysqlPool) {
    mysqlPool = mysql.createPool({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
      database: env.db.database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      namedPlaceholders: false,
    });
  }
  return mysqlPool;
}

function getSqliteDb(): DatabaseSync {
  if (!sqliteDb) {
    const dbDir = path.resolve(process.cwd(), 'database');
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    const dbFile = path.join(dbDir, 'local.sqlite');
    sqliteDb = new DatabaseSync(dbFile);
    sqliteDb.exec('PRAGMA foreign_keys = ON;');
    sqliteDb.exec('PRAGMA journal_mode = WAL;');
  }
  if (!sqliteInitialized) {
    sqliteInitialized = true;
    initializeSqliteSchemaAndSeed(sqliteDb);
  }
  return sqliteDb;
}

function initializeSqliteSchemaAndSeed(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      address TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user', 'store_owner')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_users_name ON users (name);
    CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);
    CREATE INDEX IF NOT EXISTS idx_users_address ON users (address);

    CREATE TABLE IF NOT EXISTS stores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      address TEXT NOT NULL,
      owner_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_stores_name ON stores (name);
    CREATE INDEX IF NOT EXISTS idx_stores_owner_id ON stores (owner_id);
    CREATE INDEX IF NOT EXISTS idx_stores_address ON stores (address);

    CREATE TABLE IF NOT EXISTS ratings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
      store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE ON UPDATE CASCADE,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      CONSTRAINT uq_ratings_user_store UNIQUE (user_id, store_id)
    );

    CREATE INDEX IF NOT EXISTS idx_ratings_store_id ON ratings (store_id);
    CREATE INDEX IF NOT EXISTS idx_ratings_user_id ON ratings (user_id);
  `);

  const countRow = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (countRow && countRow.count === 0) {
    const adminHash = bcrypt.hashSync('Admin@1234', 10);
    const ownerHash = bcrypt.hashSync('Owner@1234', 10);
    const userHash = bcrypt.hashSync('User@12345', 10);

    const insertUser = db.prepare(
      'INSERT INTO users (id, name, email, password, address, role) VALUES (?, ?, ?, ?, ?, ?)'
    );
    insertUser.run(1, 'System Administrator HQ', 'admin@storepulse.io', adminHash, '400 Montgomery Street, Suite 1200, San Francisco, CA 94104', 'admin');
    insertUser.run(2, 'Vikramaditya Rajendra Nair', 'vikram.owner@storepulse.io', ownerHash, '215 Mercer Street, Floor 2, Seattle, WA 98109', 'store_owner');
    insertUser.run(3, 'Meenakshi Sundaram Iyer', 'meenakshi.owner@storepulse.io', ownerHash, '742 Congress Avenue, Suite 310, Austin, TX 78701', 'store_owner');
    insertUser.run(4, 'Ananya Deshmukh Kulkarni', 'ananya.user@storepulse.io', userHash, '1180 Peachtree Street NE, Atlanta, GA 30309', 'user');
    insertUser.run(5, 'Rohanpritam Singhania Jr', 'rohan.user@storepulse.io', userHash, '55 East Monroe Street, Chicago, IL 60603', 'user');
    insertUser.run(6, 'Siddharth Narayan Menon', 'siddharth.user@storepulse.io', userHash, '88 Broad Street, Boston, MA 02110', 'user');

    const insertStore = db.prepare(
      'INSERT INTO stores (id, name, email, address, owner_id) VALUES (?, ?, ?, ?, ?)'
    );
    insertStore.run(1, 'Apex Artisanal Coffee Roasters', 'hello@apexroasters.com', '104 Pine Street, Downtown Core, Seattle, WA 98101', 2);
    insertStore.run(2, 'Veridian Organic Market & Deli', 'care@veridianmarket.com', '510 South Lamar Boulevard, Austin, TX 78704', 3);
    insertStore.run(3, 'Northstar Precision Electronics', 'support@northstarelectronics.com', '890 Westlake Avenue North, Seattle, WA 98109', 2);
    insertStore.run(4, 'Harborview Books & Stationery', 'desk@harborviewbooks.com', '330 Newbury Street, Back Bay, Boston, MA 02115', 3);
    insertStore.run(5, 'Solstice Home Furnishings Co.', 'concierge@solsticehome.com', '620 North Michigan Avenue, Chicago, IL 60611', 2);

    const insertRating = db.prepare(
      'INSERT INTO ratings (user_id, store_id, rating) VALUES (?, ?, ?)'
    );
    insertRating.run(4, 1, 5);
    insertRating.run(5, 1, 4);
    insertRating.run(6, 1, 5);
    insertRating.run(4, 2, 4);
    insertRating.run(5, 2, 5);
    insertRating.run(4, 3, 3);
    insertRating.run(6, 3, 4);
    insertRating.run(5, 4, 5);
    insertRating.run(6, 5, 4);
  }
}

function normalizeSqlForSqlite(sql: string): string {
  return sql.replace(/\bNOW\(\)/gi, "datetime('now')");
}

function wrapMySqlConnection(conn: PoolConnection): QueryExecutor {
  return {
    async query<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T[]> {
      const [rows] = await conn.execute<RowDataPacket[]>(sql, params);
      return rows as T[];
    },
    async execute(sql: string, params: SqlParam[] = []): Promise<{ insertId: number; affectedRows: number }> {
      const [result] = await conn.execute<ResultSetHeader>(sql, params);
      return { insertId: result.insertId, affectedRows: result.affectedRows };
    },
  };
}

function wrapSqliteDb(db: DatabaseSync): QueryExecutor {
  return {
    async query<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T[]> {
      const stmt = db.prepare(normalizeSqlForSqlite(sql));
      return stmt.all(...params) as T[];
    },
    async execute(sql: string, params: SqlParam[] = []): Promise<{ insertId: number; affectedRows: number }> {
      const stmt = db.prepare(normalizeSqlForSqlite(sql));
      const info = stmt.run(...params);
      return {
        insertId: Number(info.lastInsertRowid || 0),
        affectedRows: Number(info.changes || 0),
      };
    },
  };
}

export const db: QueryExecutor = {
  async query<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T[]> {
    if (useMySql) {
      const pool = getMySqlPool();
      const [rows] = await pool.execute<RowDataPacket[]>(sql, params);
      return rows as T[];
    }
    return wrapSqliteDb(getSqliteDb()).query<T>(sql, params);
  },

  async execute(sql: string, params: SqlParam[] = []): Promise<{ insertId: number; affectedRows: number }> {
    if (useMySql) {
      const pool = getMySqlPool();
      const [result] = await pool.execute<ResultSetHeader>(sql, params);
      return { insertId: result.insertId, affectedRows: result.affectedRows };
    }
    return wrapSqliteDb(getSqliteDb()).execute(sql, params);
  },
};

export async function withTransaction<T>(fn: (executor: QueryExecutor) => Promise<T>): Promise<T> {
  if (useMySql) {
    const pool = getMySqlPool();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const result = await fn(wrapMySqlConnection(conn));
      await conn.commit();
      return result;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  const sdb = getSqliteDb();
  sdb.exec('BEGIN IMMEDIATE');
  try {
    const result = await fn(wrapSqliteDb(sdb));
    sdb.exec('COMMIT');
    return result;
  } catch (error) {
    sdb.exec('ROLLBACK');
    throw error;
  }
}

export function getDatabaseEngineName(): 'mysql' | 'sqlite-local' {
  return useMySql ? 'mysql' : 'sqlite-local';
}
