import { pool } from '../config/db.js';
import { asyncHandler } from '../utils/http.js';
import { buildAlerts } from '../services/insights.service.js';

async function loadAlertContext() {
  const [vehicles] = await pool.query(`SELECT * FROM vehicles ORDER BY id`);
  const [tyres] = await pool.query(
    `SELECT t.*, v.name AS vehicle_name, v.plate AS plate
       FROM tyres t JOIN vehicles v ON v.id = t.vehicle_id`,
  );
  const [rotations] = await pool.query(
    `SELECT vehicle_id, odometer_km, performed_at
       FROM maintenance_logs
      WHERE type = 'rotation'
      ORDER BY performed_at DESC, id DESC`,
  );

  // Latest rotation per vehicle (rows arrive newest-first).
  const lastRotationByVehicle = new Map();
  for (const r of rotations) {
    if (!lastRotationByVehicle.has(r.vehicle_id)) {
      lastRotationByVehicle.set(r.vehicle_id, r);
    }
  }
  return { vehicles, tyres, lastRotationByVehicle };
}

// GET /api/alerts
export const listAlerts = asyncHandler(async (req, res) => {
  const { vehicles, tyres, lastRotationByVehicle } = await loadAlertContext();
  const alerts = buildAlerts(vehicles, tyres, lastRotationByVehicle);

  const summary = alerts.reduce(
    (acc, a) => {
      acc.total += 1;
      acc[a.severity] = (acc[a.severity] || 0) + 1;
      return acc;
    },
    { total: 0, critical: 0, high: 0, warning: 0, info: 0 },
  );

  res.json({ success: true, data: alerts, meta: { summary } });
});

export { loadAlertContext };
