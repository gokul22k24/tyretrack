import { pool } from '../config/db.js';
import { asyncHandler, ApiError, toNumber, todayISO } from '../utils/http.js';
import { tyreHealth, LEGAL_TREAD_MM } from '../services/insights.service.js';

const TYRE_FIELDS = [
  'vehicle_id', 'position', 'status', 'brand', 'model', 'size_spec', 'serial_number',
  'category', 'expected_lifespan_km', 'dot_code', 'manufactured_at', 'installed_at',
  'installed_odometer_km', 'current_km', 'initial_tread_mm', 'current_tread_mm',
  'wear_rate_mm_per_1000km', 'last_pressure_psi', 'target_pressure_psi',
  'last_checked_at', 'last_rotated_at', 'last_rotated_km', 'purchase_cost',
  'retired_at', 'retired_reason',
];

const NULLABLE_TEXT = new Set([
  'position', 'serial_number', 'dot_code', 'manufactured_at', 'installed_at',
  'last_checked_at', 'last_rotated_at', 'retired_at', 'retired_reason', 'model', 'size_spec',
]);

const NUMERIC_FIELDS = new Set([
  'vehicle_id', 'expected_lifespan_km', 'installed_odometer_km', 'current_km',
  'initial_tread_mm', 'current_tread_mm', 'wear_rate_mm_per_1000km',
  'last_pressure_psi', 'target_pressure_psi', 'last_rotated_km', 'purchase_cost',
]);

function normalise(body) {
  const data = {};
  for (const key of TYRE_FIELDS) {
    if (body[key] === undefined) continue;
    let value = body[key];

    if (value === '' && NULLABLE_TEXT.has(key)) value = null;
    if (typeof value === 'string' && ['serial_number', 'dot_code'].includes(key) && value) {
      value = value.trim().toUpperCase();
    } else if (typeof value === 'string' && !NUMERIC_FIELDS.has(key) && value !== null) {
      value = value.trim();
    }
    if (NUMERIC_FIELDS.has(key)) value = toNumber(value, null);
    data[key] = value;
  }
  return data;
}

// Estimate remaining km from current tread and wear rate (mm per 1,000 km).
function withEstimatedLife(data) {
  const tread = data.current_tread_mm;
  const rate = data.wear_rate_mm_per_1000km;
  if (tread !== undefined && rate !== undefined && rate > 0) {
    data.estimated_remaining_km = Math.max(
      0,
      Math.round(((tread - LEGAL_TREAD_MM) / rate) * 1000),
    );
  }
  return data;
}

function validate(data, { partial = false } = {}) {
  const errors = [];
  if (!partial || data.vehicle_id !== undefined) {
    if (!data.vehicle_id) errors.push('Vehicle is required');
  }
  if (!partial && !data.brand) errors.push('Brand is required');
  if (data.current_tread_mm !== undefined && data.current_tread_mm !== null) {
    if (data.current_tread_mm < 0 || data.current_tread_mm > 20) {
      errors.push('Current tread must be between 0 and 20 mm');
    }
  }
  if (data.initial_tread_mm !== undefined && data.initial_tread_mm !== null) {
    if (data.initial_tread_mm < 1.6 || data.initial_tread_mm > 20) {
      errors.push('Initial tread must be between 1.6 and 20 mm');
    }
  }
  for (const key of ['last_pressure_psi', 'target_pressure_psi']) {
    if (data[key] !== undefined && data[key] !== null && (data[key] < 0 || data[key] > 150)) {
      errors.push('Pressure must be between 0 and 150 psi');
    }
  }
  if (errors.length) throw new ApiError(400, errors.join(' • '));
}

const SELECT_WITH_VEHICLE = `
  SELECT t.*, v.name AS vehicle_name, v.plate AS plate, v.vehicle_type
    FROM tyres t
    JOIN vehicles v ON v.id = t.vehicle_id
`;

// GET /api/tyres?vehicleId=&status=&position=&q=
export const listTyres = asyncHandler(async (req, res) => {
  const clauses = [];
  const params = [];
  const { vehicleId, status, position, q } = req.query;

  if (vehicleId) {
    clauses.push('t.vehicle_id = ?');
    params.push(Number(vehicleId));
  }
  if (status && ['active', 'retired'].includes(status)) {
    clauses.push('t.status = ?');
    params.push(status);
  }
  if (position) {
    clauses.push('t.position = ?');
    params.push(position);
  }
  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    clauses.push('(t.brand LIKE ? OR t.model LIKE ? OR t.size_spec LIKE ? OR t.serial_number LIKE ?)');
    params.push(like, like, like, like);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `${SELECT_WITH_VEHICLE}
      ${where}
      ORDER BY t.status = 'active' DESC, t.vehicle_id,
               FIELD(t.position,'FL','FR','ML','MR','RL','RR','RL_OUTER','RR_OUTER','SPARE','SPARE_2'),
               t.id`,
    params,
  );

  const data = rows.map((t) => ({ ...t, healthScore: tyreHealth(t) }));
  res.json({ success: true, data });
});

// GET /api/tyres/:id
export const getTyre = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`${SELECT_WITH_VEHICLE} WHERE t.id = ?`, [Number(req.params.id)]);
  if (!rows.length) throw new ApiError(404, 'Tyre not found');
  res.json({ success: true, data: { ...rows[0], healthScore: tyreHealth(rows[0]) } });
});

// POST /api/tyres
export const createTyre = asyncHandler(async (req, res) => {
  const data = withEstimatedLife(normalise(req.body || {}));
  validate(data);

  const [vehicle] = await pool.query(`SELECT id FROM vehicles WHERE id = ?`, [data.vehicle_id]);
  if (!vehicle.length) throw new ApiError(400, 'Selected vehicle does not exist');

  const [result] = await pool.query(`INSERT INTO tyres SET ?`, [data]);
  const [rows] = await pool.query(`${SELECT_WITH_VEHICLE} WHERE t.id = ?`, [result.insertId]);
  res.status(201).json({ success: true, message: 'Tyre added to inventory', data: rows[0] });
});

// PUT /api/tyres/:id
export const updateTyre = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [existing] = await pool.query(`SELECT id FROM tyres WHERE id = ?`, [id]);
  if (!existing.length) throw new ApiError(404, 'Tyre not found');

  const data = withEstimatedLife(normalise(req.body || {}));
  validate(data, { partial: true });
  if (!Object.keys(data).length) throw new ApiError(400, 'No fields to update');

  await pool.query(`UPDATE tyres SET ? WHERE id = ?`, [data, id]);
  const [rows] = await pool.query(`${SELECT_WITH_VEHICLE} WHERE t.id = ?`, [id]);
  res.json({ success: true, message: 'Tyre updated', data: rows[0] });
});

// PATCH /api/tyres/:id/retire
export const retireTyre = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [existing] = await pool.query(`SELECT id, status FROM tyres WHERE id = ?`, [id]);
  if (!existing.length) throw new ApiError(404, 'Tyre not found');
  if (existing[0].status === 'retired') throw new ApiError(400, 'Tyre is already retired');

  const reason = req.body?.reason ? String(req.body.reason).trim().slice(0, 200) : 'Retired from service';
  await pool.query(
    `UPDATE tyres SET status = 'retired', retired_at = ?, retired_reason = ? WHERE id = ?`,
    [todayISO(), reason, id],
  );
  const [rows] = await pool.query(`${SELECT_WITH_VEHICLE} WHERE t.id = ?`, [id]);
  res.json({ success: true, message: 'Tyre retired', data: rows[0] });
});

// PATCH /api/tyres/:id/reading  — quick tread / pressure check
export const updateReading = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [existing] = await pool.query(`SELECT * FROM tyres WHERE id = ?`, [id]);
  if (!existing.length) throw new ApiError(404, 'Tyre not found');

  const data = {};
  const tread = toNumber(req.body?.current_tread_mm, null);
  const pressure = toNumber(req.body?.last_pressure_psi, null);
  const currentKm = toNumber(req.body?.current_km, null);

  if (tread !== null) {
    if (tread < 0 || tread > 20) throw new ApiError(400, 'Tread must be between 0 and 20 mm');
    data.current_tread_mm = tread;
  }
  if (pressure !== null) {
    if (pressure < 0 || pressure > 150) throw new ApiError(400, 'Pressure must be between 0 and 150 psi');
    data.last_pressure_psi = pressure;
  }
  if (currentKm !== null && currentKm >= 0) data.current_km = currentKm;
  data.last_checked_at = todayISO();

  const merged = withEstimatedLife({ ...existing[0], ...data });
  data.estimated_remaining_km = merged.estimated_remaining_km;

  await pool.query(`UPDATE tyres SET ? WHERE id = ?`, [data, id]);
  const [rows] = await pool.query(`${SELECT_WITH_VEHICLE} WHERE t.id = ?`, [id]);
  res.json({ success: true, message: 'Reading saved', data: rows[0] });
});

// DELETE /api/tyres/:id
export const deleteTyre = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [result] = await pool.query(`DELETE FROM tyres WHERE id = ?`, [id]);
  if (result.affectedRows === 0) throw new ApiError(404, 'Tyre not found');
  res.json({ success: true, message: 'Tyre deleted', data: { id } });
});
