import { Pool } from 'pg';

declare global {
  // eslint-disable-next-line no-var
  var __pgPool: Pool | undefined;
}

function createPool(): Pool {
  return new Pool({
    host:     process.env.PG_HOST     ?? '127.0.0.1',
    port:     Number(process.env.PG_PORT ?? 5432),
    database: process.env.PG_DB       ?? 'aliq',
    user:     process.env.PG_USER     ?? 'ggmediahub',
    password: process.env.PG_PASSWORD,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 3000,
  });
}

export function getPool(): Pool {
  if (!global.__pgPool) global.__pgPool = createPool();
  return global.__pgPool;
}

export async function query<T extends object = Record<string, unknown>>(
  sql: string,
  params?: unknown[],
): Promise<T[]> {
  const { rows } = await getPool().query(sql, params);
  return rows as T[];
}

export async function queryOne<T extends object = Record<string, unknown>>(
  sql: string,
  params?: unknown[],
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}
