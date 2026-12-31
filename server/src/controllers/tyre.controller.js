import { pool } from '../config/db.js';
import { asyncHandler, ApiError, toNumber, todayISO } from '../utils/http.js';
import {
  tyreHealth,
  LEGAL_TREAD_MM,
  barToPsi,
  psiToBar,
  pressureStatus,
  treadCondition,
} from '../services/insights.service.js';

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
  const source = {
    ...body,
    size_spec: body.size_spec !== undefined ? body.size_spec : body.size,
    installed_at: body.installed_at !== undefined ? body.installed_at : body.installation_date,
  };
  const data = {};
  for (const key of TYRE_FIELDS) {
    if (source[key] === undefined) continue;
    let value = source[key];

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

function formatTyreRow(row) {
  return {
    ...row,
    healthScore: tyreHealth(row),
    last_pressure_bar: psiToBar(row.last_pressure_psi),
    target_pressure_bar: psiToBar(row.target_pressure_psi),
    pressureStatus: pressureStatus(row.last_pressure_psi, row.target_pressure_psi),
  };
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

  const data = rows.map(formatTyreRow);
  res.json({ success: true, data });
});

// GET /api/tyres/:id
export const getTyre = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`${SELECT_WITH_VEHICLE} WHERE t.id = ?`, [Number(req.params.id)]);
  if (!rows.length) throw new ApiError(404, 'Tyre not found');
  res.json({ success: true, data: formatTyreRow(rows[0]) });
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

const FOUR_POSITIONS = ['FL', 'FR', 'RL', 'RR'];

// POST /api/tyres/register-set  — register 4 tyres (FL, FR, RL, RR) in one transaction
export const registerTyreSet = asyncHandler(async (req, res) => {
  const vehicleId = toNumber(req.body?.vehicle_id, null);
  const items = Array.isArray(req.body?.tyres) ? req.body.tyres : [];

  if (!vehicleId) throw new ApiError(400, 'Vehicle is required');
  if (items.length !== 4) {
    throw new ApiError(400, 'Exactly 4 tyres (FL, FR, RL, RR) are required');
  }

  const [vehicles] = await pool.query(
    `SELECT id, recommended_front_psi, recommended_rear_psi, odometer_km FROM vehicles WHERE id = ?`,
    [vehicleId],
  );
  if (!vehicles.length) throw new ApiError(400, 'Selected vehicle does not exist');
  const vehicle = vehicles[0];

  const seenPositions = new Set();
  const seenSerials = new Set();
  const prepared = [];

  for (let i = 0; i < items.length; i += 1) {
    const raw = items[i] || {};
    const pos = String(raw.position || FOUR_POSITIONS[i]).trim().toUpperCase();
    if (!FOUR_POSITIONS.includes(pos)) {
      throw new ApiError(400, `Invalid tyre position "${pos}". Must be FL, FR, RL, or RR`);
    }
    if (seenPositions.has(pos)) {
      throw new ApiError(400, `Duplicate position ${pos} in submission`);
    }
    seenPositions.add(pos);

    const brand = String(raw.brand || '').trim();
    const sizeSpec = String(raw.size_spec ?? raw.size ?? '').trim();
    const serialNumber = String(raw.serial_number || '').trim().toUpperCase();
    const installedAt = String(raw.installed_at ?? raw.installation_date ?? '').trim();

    if (!brand) throw new ApiError(400, `${pos}: Brand is required`);
    if (!sizeSpec) throw new ApiError(400, `${pos}: Size is required`);
    if (!serialNumber) throw new ApiError(400, `${pos}: Serial number is required`);
    if (!installedAt) throw new ApiError(400, `${pos}: Installation date is required`);

    if (seenSerials.has(serialNumber)) {
      throw new ApiError(400, `Duplicate serial number "${serialNumber}" in the 4-tyre set`);
    }
    seenSerials.add(serialNumber);

    const targetPsi =
      pos === 'FL' || pos === 'FR'
        ? Number(vehicle.recommended_front_psi || 33)
        : Number(vehicle.recommended_rear_psi || 32);

    prepared.push(
      withEstimatedLife({
        vehicle_id: vehicleId,
        position: pos,
        status: 'active',
        brand,
        model: String(raw.model || '').trim(),
        size_spec: sizeSpec,
        serial_number: serialNumber,
        category: raw.category || 'all_season',
        installed_at: installedAt,
        installed_odometer_km: Number(vehicle.odometer_km || 0),
        initial_tread_mm: toNumber(raw.initial_tread_mm, 8),
        current_tread_mm: toNumber(raw.current_tread_mm, 8),
        wear_rate_mm_per_1000km: 0.12,
        last_pressure_psi: targetPsi,
        target_pressure_psi: targetPsi,
        last_checked_at: todayISO(),
      }),
    );
  }

  const serialList = Array.from(seenSerials);
  const [dups] = await pool.query(
    `SELECT serial_number FROM tyres WHERE serial_number IN (?)`,
    [serialList],
  );
  if (dups.length) {
    throw new ApiError(
      409,
      `Serial number already registered: ${dups.map((d) => d.serial_number).join(', ')}`,
    );
  }

  const conn = await pool.getConnection();
  const insertedIds = [];
  try {
    await conn.beginTransaction();
    for (const row of prepared) {
      const [result] = await conn.query(`INSERT INTO tyres SET ?`, [row]);
      insertedIds.push(result.insertId);
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  const [created] = await pool.query(`${SELECT_WITH_VEHICLE} WHERE t.id IN (?)`, [insertedIds]);
  res.status(201).json({
    success: true,
    message: '4 tyres registered (FL, FR, RL, RR)',
    data: created.map((t) => ({ ...t, healthScore: tyreHealth(t) })),
  });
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
  let pressure = toNumber(req.body?.last_pressure_psi, null);
  const pressureBar = toNumber(req.body?.last_pressure_bar, null);
  const unit = String(req.body?.pressure_unit || 'psi').toLowerCase();
  const rawPressure = toNumber(req.body?.pressure, null);
  const currentKm = toNumber(req.body?.current_km, null);
  const recordedAt = String(req.body?.recorded_at || todayISO()).slice(0, 10);
  const notes = String(req.body?.notes || '').trim().slice(0, 250);

  if (pressure === null && pressureBar !== null) {
    pressure = barToPsi(pressureBar);
  } else if (pressure === null && rawPressure !== null) {
    pressure = unit === 'bar' ? barToPsi(rawPressure) : rawPressure;
  }

  if (tread !== null) {
    if (tread < 0 || tread > 20) throw new ApiError(400, 'Tread must be between 0 and 20 mm');
    data.current_tread_mm = tread;
  }
  if (pressure !== null) {
    if (pressure < 0 || pressure > 150) throw new ApiError(400, 'Pressure must be between 0 and 150 psi (0–10.3 bar)');
    data.last_pressure_psi = pressure;
  }
  if (currentKm !== null && currentKm >= 0) data.current_km = currentKm;
  data.last_checked_at = recordedAt;

  const merged = withEstimatedLife({ ...existing[0], ...data });
  data.estimated_remaining_km = merged.estimated_remaining_km;

  await pool.query(`UPDATE tyres SET ? WHERE id = ?`, [data, id]);

  if (pressure !== null) {
    const target = Number(existing[0].target_pressure_psi || 33);
    await pool.query(
      `INSERT INTO pressure_readings
        (vehicle_id, tyre_id, position, pressure_psi, pressure_bar, target_pressure_psi, status, recorded_at, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        existing[0].vehicle_id,
        id,
        existing[0].position,
        pressure,
        psiToBar(pressure),
        target,
        pressureStatus(pressure, target),
        recordedAt,
        notes,
      ],
    );
  }

  if (tread !== null) {
    await pool.query(
      `INSERT INTO tread_readings
        (vehicle_id, tyre_id, position, tread_mm, odometer_km, condition_status, recorded_at, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        existing[0].vehicle_id,
        id,
        existing[0].position,
        tread,
        currentKm !== null && currentKm >= 0 ? currentKm : Number(existing[0].current_km || 0),
        treadCondition(tread),
        recordedAt,
        notes,
      ],
    );
  }

  const [rows] = await pool.query(`${SELECT_WITH_VEHICLE} WHERE t.id = ?`, [id]);
  res.json({ success: true, message: 'Reading saved', data: formatTyreRow(rows[0]) });
});

// GET /api/tyres/pressure-history?vehicleId=&position=&from=&to=&status=
export const listPressureHistory = asyncHandler(async (req, res) => {
  const { vehicleId, position, from, to, status } = req.query;
  const clauses = [];
  const params = [];

  if (vehicleId) {
    clauses.push('pr.vehicle_id = ?');
    params.push(Number(vehicleId));
  }
  if (position) {
    clauses.push('pr.position = ?');
    params.push(String(position).trim().toUpperCase());
  }
  if (from) {
    clauses.push('pr.recorded_at >= ?');
    params.push(String(from).slice(0, 10));
  }
  if (to) {
    clauses.push('pr.recorded_at <= ?');
    params.push(String(to).slice(0, 10));
  }
  if (status && ['low', 'normal', 'high'].includes(String(status))) {
    clauses.push('pr.status = ?');
    params.push(String(status));
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT pr.*, v.name AS vehicle_name, v.plate AS plate,
            t.brand AS brand, t.model AS model, t.size_spec AS size_spec
       FROM pressure_readings pr
       JOIN vehicles v ON v.id = pr.vehicle_id
       JOIN tyres t ON t.id = pr.tyre_id
      ${where}
      ORDER BY pr.recorded_at DESC, pr.id DESC
      LIMIT 500`,
    params,
  );

  res.json({ success: true, data: rows });
});

// POST /api/tyres/pressure-history
export const createPressureReading = asyncHandler(async (req, res) => {
  const tyreId = toNumber(req.body?.tyre_id, null);
  if (!tyreId) throw new ApiError(400, 'Select a tyre');

  const [tyres] = await pool.query(`SELECT * FROM tyres WHERE id = ?`, [tyreId]);
  if (!tyres.length) throw new ApiError(404, 'Tyre not found');
  const tyre = tyres[0];

  const unit = String(req.body?.pressure_unit || 'psi').toLowerCase();
  let pressure = toNumber(req.body?.last_pressure_psi, null);
  const rawPressure = toNumber(req.body?.pressure, null);
  if (pressure === null && rawPressure !== null) {
    pressure = unit === 'bar' ? barToPsi(rawPressure) : rawPressure;
  }
  if (pressure === null || pressure <= 0 || pressure > 150) {
    throw new ApiError(400, 'Enter a valid pressure between 1 and 150 psi (0.1–10.3 bar)');
  }

  const recordedAt = String(req.body?.recorded_at || todayISO()).slice(0, 10);
  const notes = String(req.body?.notes || '').trim().slice(0, 250);
  const target = Number(tyre.target_pressure_psi || 33);
  const pBar = psiToBar(pressure);
  const stat = pressureStatus(pressure, target);

  const [result] = await pool.query(
    `INSERT INTO pressure_readings
      (vehicle_id, tyre_id, position, pressure_psi, pressure_bar, target_pressure_psi, status, recorded_at, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [tyre.vehicle_id, tyre.id, tyre.position, pressure, pBar, target, stat, recordedAt, notes],
  );

  // Update tyre's latest pressure if this reading is current or newer.
  if (!tyre.last_checked_at || recordedAt >= String(tyre.last_checked_at).slice(0, 10)) {
    await pool.query(
      `UPDATE tyres SET last_pressure_psi = ?, last_checked_at = ? WHERE id = ?`,
      [pressure, recordedAt, tyre.id],
    );
  }

  const [rows] = await pool.query(
    `SELECT pr.*, v.name AS vehicle_name, v.plate AS plate,
            t.brand AS brand, t.model AS model, t.size_spec AS size_spec
       FROM pressure_readings pr
       JOIN vehicles v ON v.id = pr.vehicle_id
       JOIN tyres t ON t.id = pr.tyre_id
      WHERE pr.id = ?`,
    [result.insertId],
  );

  res.status(201).json({ success: true, message: 'Pressure reading recorded', data: rows[0] });
});

// GET /api/tyres/tread-history?vehicleId=&position=&condition=&from=&to=
export const listTreadHistory = asyncHandler(async (req, res) => {
  const { vehicleId, position, condition, from, to } = req.query;
  const clauses = [];
  const params = [];

  if (vehicleId) {
    clauses.push('tr.vehicle_id = ?');
    params.push(Number(vehicleId));
  }
  if (position) {
    clauses.push('tr.position = ?');
    params.push(String(position).trim().toUpperCase());
  }
  if (condition && ['good', 'monitor', 'replace_soon', 'critical'].includes(String(condition))) {
    clauses.push('tr.condition_status = ?');
    params.push(String(condition));
  }
  if (from) {
    clauses.push('tr.recorded_at >= ?');
    params.push(String(from).slice(0, 10));
  }
  if (to) {
    clauses.push('tr.recorded_at <= ?');
    params.push(String(to).slice(0, 10));
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT tr.*, v.name AS vehicle_name, v.plate AS plate,
            t.brand AS brand, t.model AS model, t.size_spec AS size_spec, t.initial_tread_mm
       FROM tread_readings tr
       JOIN vehicles v ON v.id = tr.vehicle_id
       JOIN tyres t ON t.id = tr.tyre_id
      ${where}
      ORDER BY tr.recorded_at DESC, tr.id DESC
      LIMIT 500`,
    params,
  );

  res.json({ success: true, data: rows });
});

// POST /api/tyres/tread-history
export const createTreadReading = asyncHandler(async (req, res) => {
  const tyreId = toNumber(req.body?.tyre_id, null);
  if (!tyreId) throw new ApiError(400, 'Select a tyre');

  const [tyres] = await pool.query(
    `SELECT t.*, v.odometer_km AS vehicle_odometer_km
       FROM tyres t JOIN vehicles v ON v.id = t.vehicle_id
      WHERE t.id = ?`,
    [tyreId],
  );
  if (!tyres.length) throw new ApiError(404, 'Tyre not found');
  const tyre = tyres[0];

  const treadMm = toNumber(req.body?.tread_mm, null);
  if (treadMm === null || treadMm < 0 || treadMm > 20) {
    throw new ApiError(400, 'Tread depth must be between 0 and 20 mm');
  }

  const odometerKm = toNumber(req.body?.odometer_km, Number(tyre.vehicle_odometer_km || 0));
  if (odometerKm < 0) throw new ApiError(400, 'Mileage cannot be negative');

  const recordedAt = String(req.body?.recorded_at || todayISO()).slice(0, 10);
  const notes = String(req.body?.notes || '').trim().slice(0, 250);
  const cond = treadCondition(treadMm);

  const [result] = await pool.query(
    `INSERT INTO tread_readings
      (vehicle_id, tyre_id, position, tread_mm, odometer_km, condition_status, recorded_at, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [tyre.vehicle_id, tyre.id, tyre.position, treadMm, odometerKm, cond, recordedAt, notes],
  );

  if (!tyre.last_checked_at || recordedAt >= String(tyre.last_checked_at).slice(0, 10)) {
    const merged = withEstimatedLife({ ...tyre, current_tread_mm: treadMm });
    await pool.query(
      `UPDATE tyres SET current_tread_mm = ?, estimated_remaining_km = ?, last_checked_at = ? WHERE id = ?`,
      [treadMm, merged.estimated_remaining_km, recordedAt, tyre.id],
    );
  }

  const [rows] = await pool.query(
    `SELECT tr.*, v.name AS vehicle_name, v.plate AS plate,
            t.brand AS brand, t.model AS model, t.size_spec AS size_spec, t.initial_tread_mm
       FROM tread_readings tr
       JOIN vehicles v ON v.id = tr.vehicle_id
       JOIN tyres t ON t.id = tr.tyre_id
      WHERE tr.id = ?`,
    [result.insertId],
  );

  res.status(201).json({ success: true, message: 'Tread depth measurement saved', data: rows[0] });
});

// DELETE /api/tyres/:id
export const deleteTyre = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [result] = await pool.query(`DELETE FROM tyres WHERE id = ?`, [id]);
  if (result.affectedRows === 0) throw new ApiError(404, 'Tyre not found');
  res.json({ success: true, message: 'Tyre deleted', data: { id } });
});
