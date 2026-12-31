import { pool } from '../config/db.js';
import { asyncHandler, ApiError, toNumber } from '../utils/http.js';

const SERVICE_TYPES = [
  'rotation', 'alignment', 'balancing', 'puncture_repair', 'replacement',
  'pressure_inspection', 'tread_inspection', 'servicing', 'other',
];

const FIELDS = [
  'vehicle_id', 'type', 'odometer_km', 'performed_at', 'cost',
  'service_center', 'description', 'notes',
];

function normalise(body) {
  const data = {};
  for (const key of FIELDS) {
    if (body[key] === undefined) continue;
    let value = body[key];
    if (['odometer_km', 'cost'].includes(key)) value = toNumber(value, 0);
    if (typeof value === 'string') value = value.trim();
    if (value === '') value = key === 'service_center' || key === 'description' || key === 'notes' ? '' : value;
    data[key] = value;
  }
  return data;
}

function validate(data, { partial = false } = {}) {
  const errors = [];
  if (!partial || data.vehicle_id !== undefined) {
    if (!data.vehicle_id) errors.push('Vehicle is required');
  }
  if (!partial || data.type !== undefined) {
    if (!data.type || !SERVICE_TYPES.includes(data.type)) errors.push('Valid service type is required');
  }
  if (!partial || data.performed_at !== undefined) {
    if (!data.performed_at) errors.push('Service date is required');
  }
  if (data.odometer_km !== undefined && data.odometer_km < 0) errors.push('Odometer cannot be negative');
  if (data.cost !== undefined && data.cost < 0) errors.push('Cost cannot be negative');
  if (errors.length) throw new ApiError(400, errors.join(' • '));
}

const SELECT_WITH_VEHICLE = `
  SELECT m.*, v.name AS vehicle_name, v.plate AS plate
    FROM maintenance_logs m
    JOIN vehicles v ON v.id = m.vehicle_id
`;

// GET /api/services?vehicleId=&type=
export const listServices = asyncHandler(async (req, res) => {
  const clauses = [];
  const params = [];
  const { vehicleId, type } = req.query;

  if (vehicleId) {
    clauses.push('m.vehicle_id = ?');
    params.push(Number(vehicleId));
  }
  if (type && SERVICE_TYPES.includes(type)) {
    clauses.push('m.type = ?');
    params.push(type);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `${SELECT_WITH_VEHICLE} ${where}
     ORDER BY m.performed_at DESC, m.id DESC
     LIMIT 500`,
    params,
  );
  res.json({ success: true, data: rows });
});

// POST /api/services
export const createService = asyncHandler(async (req, res) => {
  const data = normalise(req.body || {});
  validate(data);

  const [vehicle] = await pool.query(`SELECT id, odometer_km FROM vehicles WHERE id = ?`, [data.vehicle_id]);
  if (!vehicle.length) throw new ApiError(400, 'Selected vehicle does not exist');

  const [result] = await pool.query(`INSERT INTO maintenance_logs SET ?`, [data]);

  // Keep the vehicle odometer in sync when a higher reading is logged.
  if (data.odometer_km && data.odometer_km > Number(vehicle[0].odometer_km)) {
    await pool.query(`UPDATE vehicles SET odometer_km = ? WHERE id = ?`, [
      data.odometer_km,
      data.vehicle_id,
    ]);
  }

  const [rows] = await pool.query(`${SELECT_WITH_VEHICLE} WHERE m.id = ?`, [result.insertId]);
  res.status(201).json({ success: true, message: 'Service record added', data: rows[0] });
});

// PUT /api/services/:id
export const updateService = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [existing] = await pool.query(`SELECT id FROM maintenance_logs WHERE id = ?`, [id]);
  if (!existing.length) throw new ApiError(404, 'Service record not found');

  const data = normalise(req.body || {});
  validate(data, { partial: true });
  if (!Object.keys(data).length) throw new ApiError(400, 'No fields to update');

  await pool.query(`UPDATE maintenance_logs SET ? WHERE id = ?`, [data, id]);
  const [rows] = await pool.query(`${SELECT_WITH_VEHICLE} WHERE m.id = ?`, [id]);
  res.json({ success: true, message: 'Service record updated', data: rows[0] });
});

// DELETE /api/services/:id
export const deleteService = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [result] = await pool.query(`DELETE FROM maintenance_logs WHERE id = ?`, [id]);
  if (result.affectedRows === 0) throw new ApiError(404, 'Service record not found');
  res.json({ success: true, message: 'Service record deleted', data: { id } });
});
