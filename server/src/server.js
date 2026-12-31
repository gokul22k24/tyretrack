import dotenv from 'dotenv';
import app from './app.js';
import { testConnection, pool } from './config/db.js';
import { initializeDatabase } from './scripts/initDb.js';

dotenv.config();

const PORT = Number(process.env.PORT) || 4000;

async function start() {
  // First boot: create the database, tables and demo data automatically.
  try {
    await initializeDatabase();
  } catch (err) {
    console.error('[start] Database initialization failed:', err.message);
    console.error('[start] The API will still start and report a degraded database.');
  }

  await testConnection();

  const server = app.listen(PORT, () => {
    console.log('');
    console.log('  🚗 TyreTrack API running');
    console.log(`  ➜  Local:   http://localhost:${PORT}`);
    console.log(`  ➜  Health:  http://localhost:${PORT}/api/health`);
    console.log('');
  });

  const shutdown = async (signal) => {
    console.log(`\n[server] ${signal} received — closing...`);
    server.close(async () => {
      await pool.end().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 5000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
