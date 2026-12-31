/**
 * Database initializer.
 *
 * - Connects to MySQL WITHOUT selecting a database
 * - Applies src/sql/schema.sql  (creates tyretrack + tables, idempotent)
 * - Seeds demo data only when the vehicles table is empty
 *
 * Safe to run repeatedly:  npm run init-db
 * Also invoked automatically by the server on first boot.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SQL_DIR = path.join(__dirname, '..', 'sql');

dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

const baseConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true,
  decimalNumbers: true,
};

const dbName = process.env.DB_NAME || 'tyretrack';

function readSql(file) {
  return fs.readFileSync(path.join(SQL_DIR, file), 'utf8');
}

export async function initializeDatabase() {
  const conn = await mysql.createConnection(baseConfig);
  try {
    console.log('[init-db] Applying schema...');
    await conn.query(readSql('schema.sql'));

    // Ensure profile & account settings columns exist on pre-existing users tables.
    const userColumns = [
      ['phone', 'VARCHAR(25) NULL AFTER email'],
      ['distance_unit', "ENUM('km','mi') NOT NULL DEFAULT 'km' AFTER role"],
      ['pressure_unit', "ENUM('psi','bar','kpa') NOT NULL DEFAULT 'psi' AFTER distance_unit"],
      ['email_alerts', 'TINYINT(1) NOT NULL DEFAULT 1 AFTER pressure_unit'],
      ['rotation_reminders', 'TINYINT(1) NOT NULL DEFAULT 1 AFTER email_alerts'],
    ];
    for (const [col, def] of userColumns) {
      const [cols] = await conn.query(
        `SELECT COLUMN_NAME FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = ?`,
        [dbName, col],
      );
      if (!cols.length) {
        await conn.query(`ALTER TABLE \`${dbName}\`.users ADD COLUMN ${col} ${def};`);
      }
    }

    const [rows] = await conn.query(
      `SELECT COUNT(*) AS count FROM \`${dbName}\`.vehicles;`,
    );
    const vehicleCount = Number(rows[0].count);

    if (vehicleCount === 0) {
      console.log('[init-db] Empty database — seeding demo data...');
      await conn.query(readSql('seed.sql'));
      console.log('[init-db] Seed complete.');
    } else {
      console.log(`[init-db] ${vehicleCount} vehicle(s) already present — skipping seed.`);
    }

    // Seed starter pressure history if pressure_readings is empty.
    const [prRows] = await conn.query(
      `SELECT COUNT(*) AS count FROM \`${dbName}\`.pressure_readings;`,
    );
    if (Number(prRows[0].count) === 0) {
      const [activeTyres] = await conn.query(
        `SELECT id, vehicle_id, position, last_pressure_psi, target_pressure_psi
           FROM \`${dbName}\`.tyres
          WHERE status = 'active' AND last_pressure_psi > 0
          LIMIT 12`,
      );
      const offsets = [
        { daysAgo: 28, delta: 0.5 },
        { daysAgo: 14, delta: -0.5 },
        { daysAgo: 0, delta: 0 },
      ];
      for (const t of activeTyres) {
        for (const off of offsets) {
          const psi = Math.max(10, Math.round((Number(t.last_pressure_psi) + off.delta) * 10) / 10);
          const bar = Math.round((psi / 14.5037738) * 100) / 100;
          const target = Number(t.target_pressure_psi || 33);
          const diff = psi - target;
          const status = diff <= -3 ? 'low' : diff >= 3 ? 'high' : 'normal';
          await conn.query(
            `INSERT INTO \`${dbName}\`.pressure_readings
              (vehicle_id, tyre_id, position, pressure_psi, pressure_bar, target_pressure_psi, status, recorded_at, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, DATE_SUB(CURDATE(), INTERVAL ? DAY), ?)`,
            [
              t.vehicle_id,
              t.id,
              t.position,
              psi,
              bar,
              target,
              status,
              off.daysAgo,
              off.daysAgo === 0 ? 'Latest reading' : 'Routine cold check',
            ],
          );
        }
      }
      if (activeTyres.length) {
        console.log('[init-db] Seeded starter pressure history.');
      }
    }

    // Seed starter tread wear history if tread_readings is empty.
    const [trRows] = await conn.query(
      `SELECT COUNT(*) AS count FROM \`${dbName}\`.tread_readings;`,
    );
    if (Number(trRows[0].count) === 0) {
      const [activeTyres] = await conn.query(
        `SELECT t.id, t.vehicle_id, t.position, t.current_tread_mm, t.initial_tread_mm, v.odometer_km
           FROM \`${dbName}\`.tyres t
           JOIN \`${dbName}\`.vehicles v ON v.id = t.vehicle_id
          WHERE t.status = 'active'
          LIMIT 12`,
      );
      const offsets = [
        { daysAgo: 60, addMm: 0.6, subKm: 2000 },
        { daysAgo: 30, addMm: 0.3, subKm: 1000 },
        { daysAgo: 0, addMm: 0, subKm: 0 },
      ];
      for (const t of activeTyres) {
        for (const off of offsets) {
          const maxTread = Number(t.initial_tread_mm || 8);
          const mm = Math.min(maxTread, Math.round((Number(t.current_tread_mm) + off.addMm) * 100) / 100);
          const odo = Math.max(0, Number(t.odometer_km || 0) - off.subKm);
          const cond = mm <= 1.6 ? 'critical' : mm < 3.0 ? 'replace_soon' : mm < 5.0 ? 'monitor' : 'good';
          await conn.query(
            `INSERT INTO \`${dbName}\`.tread_readings
              (vehicle_id, tyre_id, position, tread_mm, odometer_km, condition_status, recorded_at, notes)
             VALUES (?, ?, ?, ?, ?, ?, DATE_SUB(CURDATE(), INTERVAL ? DAY), ?)`,
            [
              t.vehicle_id,
              t.id,
              t.position,
              mm,
              odo,
              cond,
              off.daysAgo,
              off.daysAgo === 0 ? 'Latest tread measurement' : 'Periodic tread check',
            ],
          );
        }
      }
      if (activeTyres.length) {
        console.log('[init-db] Seeded starter tread wear history.');
      }
    }
    console.log(`[init-db] Database "${dbName}" is ready.`);
  } finally {
    await conn.end();
  }
}

// Allow direct execution: node src/scripts/initDb.js
const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === fileURLToPath(import.meta.url)) {
  initializeDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[init-db] Failed:', err.message);
      if (err.code === 'ER_ACCESS_DENIED_ERROR') {
        console.error('[init-db] Fix DB_USER / DB_PASSWORD in server/.env');
      }
      process.exit(1);
    });
}
