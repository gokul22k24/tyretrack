import { pool } from '../config/db.js';
import { asyncHandler, ApiError, toNumber } from '../utils/http.js';
import { vehicleHealth } from '../services/insights.service.js';

const VEHICLE_FIELDS = [
  'name', 'make', 'model', 'year', 'plate', 'vehicle_type', 'fuel_type',
  'odometer_km', 'recommended_front_psi', 'recommended_rear_psi',
  'rotation_interval_km', 'is_primary',
];

function normalise(body, { isCreate = false } = {}) {
  const source = {
    ...body,
    plate: body.plate !== undefined ? body.plate : body.registration_number,
    make: body.make !== undefined ? body.make : body.brand,
    odometer_km: body.odometer_km !== undefined ? body.odometer_km : body.mileage,
  };

  const data = {};
  for (const key of VEHICLE_FIELDS) {
    if (source[key] === undefined) continue;
    let value = source[key];
    if (key === 'plate') value = value ? String(value).trim().toUpperCase() : null;
    if (key === 'name' || key === 'make' || key === 'model') value = String(value).trim();
    if (['year', 'odometer_km', 'rotation_interval_km', 'is_primary'].includes(key)) {
      value = toNumber(value, key === 'is_primary' ? 0 : undefined);
    }
    if (['recommended_front_psi', 'recommended_rear_psi'].includes(key)) {
      value = toNumber(value, undefined);
    }
    data[key] = value;
  }
  if (isCreate && !data.name && data.make && data.model) {
    data.name = `${data.make} ${data.model}`.slice(0, 80);
  }
  if (data.is_primary !== undefined) data.is_primary = data.is_primary ? 1 : 0;
  return data;
}

function validate(data, { partial = false } = {}) {
  const errors = [];
  const requireField = (key, label) => {
    if (!partial && (data[key] === undefined || data[key] === null || data[key] === '')) {
      errors.push(`${label} is required`);
    }
  };
  requireField('make', 'Brand');
  requireField('model', 'Model');
  requireField('year', 'Year');

  if (data.year !== undefined && (data.year < 1950 || data.year > 2100)) {
    errors.push('Year must be between 1950 and 2100');
  }
  if (data.odometer_km !== undefined && data.odometer_km < 0) {
    errors.push('Mileage cannot be negative');
  }
  for (const key of ['recommended_front_psi', 'recommended_rear_psi']) {
    if (data[key] !== undefined && (data[key] < 10 || data[key] > 120)) {
      errors.push('Recommended pressure must be between 10 and 120 psi');
    }
  }
  if (data.rotation_interval_km !== undefined && data.rotation_interval_km < 1000) {
    errors.push('Rotation interval must be at least 1,000 km');
  }
  if (errors.length) throw new ApiError(400, errors.join(' • '));
}

// GET /api/vehicles
export const listVehicles = asyncHandler(async (req, res) => {
  const [vehicles] = await pool.query(
    `SELECT * FROM vehicles ORDER BY is_primary DESC, created_at DESC, id DESC`,
  );

  const [tyres] = await pool.query(
    `SELECT id, vehicle_id, position, status, current_tread_mm, initial_tread_mm,
            last_pressure_psi, target_pressure_psi
       FROM tyres`,
  );

  const tyresByVehicle = new Map();
  for (const t of tyres) {
    if (!tyresByVehicle.has(t.vehicle_id)) tyresByVehicle.set(t.vehicle_id, []);
    tyresByVehicle.get(t.vehicle_id).push(t);
  }

  const data = vehicles.map((v) => {
    const vehicleTyres = tyresByVehicle.get(v.id) || [];
    const active = vehicleTyres.filter((t) => t.status === 'active');
    const treads = active.map((t) => Number(t.current_tread_mm));
    return {
      ...v,
      plate: v.plate || '',
      tyreCount: vehicleTyres.length,
      activeTyreCount: active.length,
      avgTreadMm: treads.length
        ? Math.round((treads.reduce((a, b) => a + b, 0) / treads.length) * 10) / 10
        : null,
      minTreadMm: treads.length ? Math.min(...treads) : null,
      healthScore: vehicleHealth(vehicleTyres),
    };
  });

  res.json({ success: true, data });
});

// GET /api/vehicles/:id
export const getVehicle = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [rows] = await pool.query(`SELECT * FROM vehicles WHERE id = ?`, [id]);
  if (!rows.length) throw new ApiError(404, 'Vehicle not found');

  const [tyres] = await pool.query(
    `SELECT * FROM tyres WHERE vehicle_id = ?
     ORDER BY status = 'active' DESC,
              FIELD(position,'FL','FR','ML','MR','RL','RR','RL_OUTER','RR_OUTER','SPARE','SPARE_2'),
              id`,
    [id],
  );
  const [services] = await pool.query(
    `SELECT * FROM maintenance_logs WHERE vehicle_id = ?
     ORDER BY performed_at DESC, id DESC LIMIT 50`,
    [id],
  );

  res.json({
    success: true,
    data: {
      ...rows[0],
      plate: rows[0].plate || '',
      healthScore: vehicleHealth(tyres),
      tyres,
      services,
    },
  });
});

// POST /api/vehicles
export const createVehicle = asyncHandler(async (req, res) => {
  const data = normalise(req.body || {}, { isCreate: true });
  validate(data);

  // If this is marked primary, clear the flag on all other vehicles.
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    if (data.is_primary) await conn.query(`UPDATE vehicles SET is_primary = 0`);
    const [result] = await conn.query(`INSERT INTO vehicles SET ?`, [data]);
    await conn.commit();
    const [rows] = await pool.query(`SELECT * FROM vehicles WHERE id = ?`, [result.insertId]);
    res.status(201).json({ success: true, message: 'Vehicle added', data: rows[0] });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

// PUT /api/vehicles/:id
export const updateVehicle = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [existing] = await pool.query(`SELECT id FROM vehicles WHERE id = ?`, [id]);
  if (!existing.length) throw new ApiError(404, 'Vehicle not found');

  const data = normalise(req.body || {});
  validate(data, { partial: true });
  if (!Object.keys(data).length) throw new ApiError(400, 'No fields to update');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    if (data.is_primary) await conn.query(`UPDATE vehicles SET is_primary = 0 WHERE id <> ?`, [id]);
    await conn.query(`UPDATE vehicles SET ? WHERE id = ?`, [data, id]);
    await conn.commit();
    const [rows] = await pool.query(`SELECT * FROM vehicles WHERE id = ?`, [id]);
    res.json({ success: true, message: 'Vehicle updated', data: rows[0] });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

// DELETE /api/vehicles/:id  (tyres + logs cascade)
export const deleteVehicle = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [result] = await pool.query(`DELETE FROM vehicles WHERE id = ?`, [id]);
  if (result.affectedRows === 0) throw new ApiError(404, 'Vehicle not found');
  res.json({ success: true, message: 'Vehicle and its records deleted', data: { id } });
});
