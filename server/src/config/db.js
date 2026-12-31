import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

export const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'tyretrack',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  connectTimeout: 10000,
  // DECIMAL columns are returned as numbers instead of strings.
  decimalNumbers: true,
  dateStrings: true,
};

// Shared connection pool used by every query.
export const pool = mysql.createPool(dbConfig);

let dbConnected = false;

export function isDbConnected() {
  return dbConnected;
}

/**
 * Verify the pool can reach MySQL. Never throws — the server stays up and
 * reports a degraded / 503 state instead of crashing.
 */
export async function testConnection() {
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.ping();
    dbConnected = true;
    console.log(
      `[db] MySQL connected as ${dbConfig.user}@${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`,
    );
    return true;
  } catch (err) {
    dbConnected = false;
    console.error('[db] MySQL connection failed:', err.code || '', err.message);
    console.error('[db] Check server/.env and that the MySQL80 service is running.');
    return false;
  } finally {
    if (conn) conn.release();
  }
}
