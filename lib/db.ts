import { Pool, type QueryResultRow } from "pg";
import { databaseConfigured } from "./env";

let pool: Pool | undefined;

export function getPool() {
  if (!databaseConfigured()) throw new Error("Database is not configured");
  pool ??= new Pool({ connectionString: process.env.DATABASE_URL });
  return pool;
}

export async function query<T extends QueryResultRow>(sql: string, params: unknown[] = []) {
  const result = await getPool().query<T>(sql, params);
  return result.rows;
}
