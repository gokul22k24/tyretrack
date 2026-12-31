import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import { asyncHandler, ApiError, sendSuccess } from '../utils/http.js';
import { signToken } from '../middleware/auth.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d\s\-()]{6,25}$/;
const DISTANCE_UNITS = new Set(['km', 'mi']);
const PRESSURE_UNITS = new Set(['psi', 'bar', 'kpa']);

const USER_SELECT_FIELDS = `
  id, name, email, phone, role,
  distance_unit, pressure_unit, email_alerts, rotation_reminders, created_at
`;

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long';
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include at least one letter and one number';
  }
  return null;
}

function hashResetCode(code) {
  return crypto.createHash('sha256').update(String(code).trim().toUpperCase()).digest('hex');
}

function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    role: row.role,
    distance_unit: row.distance_unit || 'km',
    pressure_unit: row.pressure_unit || 'psi',
    email_alerts: Boolean(row.email_alerts),
    rotation_reminders: Boolean(row.rotation_reminders),
    created_at: row.created_at,
  };
}

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  const errors = [];
  if (name.length < 2 || name.length > 80) errors.push('Full name must be 2–80 characters');
  if (!EMAIL_RE.test(email)) errors.push('Enter a valid email address');
  const pwdError = validatePassword(password);
  if (pwdError) errors.push(pwdError);
  if (errors.length) throw new ApiError(400, errors.join(' • '));

  const [existing] = await pool.query(`SELECT id FROM users WHERE email = ?`, [email]);
  if (existing.length) throw new ApiError(409, 'An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    `INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'owner')`,
    [name, email, passwordHash],
  );

  const [rows] = await pool.query(`SELECT ${USER_SELECT_FIELDS} FROM users WHERE id = ?`, [
    result.insertId,
  ]);
  const user = publicUser(rows[0]);
  const token = signToken(user);

  return sendSuccess(res, { user, token }, 'Account created successfully', 201);
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!EMAIL_RE.test(email) || !password) {
    throw new ApiError(400, 'Valid email and password are required');
  }

  const [rows] = await pool.query(
    `SELECT ${USER_SELECT_FIELDS}, password_hash FROM users WHERE email = ?`,
    [email],
  );
  if (!rows.length) throw new ApiError(401, 'Invalid email or password');

  const userRow = rows[0];
  const valid = await bcrypt.compare(password, userRow.password_hash);
  if (!valid) throw new ApiError(401, 'Invalid email or password');

  const user = publicUser(userRow);
  const token = signToken(user);

  return sendSuccess(res, { user, token }, 'Signed in successfully');
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  return sendSuccess(res, null, 'Signed out successfully');
});

// GET /api/auth/me
export const me = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`SELECT ${USER_SELECT_FIELDS} FROM users WHERE id = ?`, [
    req.user.id,
  ]);
  if (!rows.length) throw new ApiError(401, 'Account not found');
  return sendSuccess(res, { user: publicUser(rows[0]) });
});

// PUT /api/auth/profile
export const updateProfile = asyncHandler(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const phoneRaw = req.body?.phone === undefined || req.body?.phone === null ? '' : String(req.body.phone).trim();
  const phone = phoneRaw || null;

  const distanceUnit = String(req.body?.distance_unit || 'km').toLowerCase();
  const pressureUnit = String(req.body?.pressure_unit || 'psi').toLowerCase();
  const emailAlerts = req.body?.email_alerts === undefined ? 1 : req.body.email_alerts ? 1 : 0;
  const rotationReminders =
    req.body?.rotation_reminders === undefined ? 1 : req.body.rotation_reminders ? 1 : 0;

  const errors = [];
  if (name.length < 2 || name.length > 80) errors.push('Full name must be 2–80 characters');
  if (!EMAIL_RE.test(email)) errors.push('Enter a valid email address');
  if (phone && !PHONE_RE.test(phone)) errors.push('Enter a valid phone number (6–25 characters)');
  if (!DISTANCE_UNITS.has(distanceUnit)) errors.push('Distance unit must be km or mi');
  if (!PRESSURE_UNITS.has(pressureUnit)) errors.push('Pressure unit must be psi, bar, or kpa');
  if (errors.length) throw new ApiError(400, errors.join(' • '));

  const [conflict] = await pool.query(
    `SELECT id FROM users WHERE email = ? AND id <> ?`,
    [email, req.user.id],
  );
  if (conflict.length) throw new ApiError(409, 'Another account is already using this email');

  await pool.query(
    `UPDATE users
        SET name = ?,
            email = ?,
            phone = ?,
            distance_unit = ?,
            pressure_unit = ?,
            email_alerts = ?,
            rotation_reminders = ?
      WHERE id = ?`,
    [name, email, phone, distanceUnit, pressureUnit, emailAlerts, rotationReminders, req.user.id],
  );

  const [rows] = await pool.query(`SELECT ${USER_SELECT_FIELDS} FROM users WHERE id = ?`, [
    req.user.id,
  ]);
  const user = publicUser(rows[0]);
  const token = signToken(user);

  return sendSuccess(res, { user, token }, 'Profile and account settings saved');
});

// PUT /api/auth/password
export const changePassword = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');

  if (!currentPassword) throw new ApiError(400, 'Current password is required');
  const pwdError = validatePassword(newPassword);
  if (pwdError) throw new ApiError(400, pwdError);

  const [rows] = await pool.query(`SELECT id, password_hash FROM users WHERE id = ?`, [
    req.user.id,
  ]);
  if (!rows.length) throw new ApiError(404, 'Account not found');

  const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!valid) throw new ApiError(400, 'Current password is incorrect');

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await pool.query(`UPDATE users SET password_hash = ? WHERE id = ?`, [passwordHash, req.user.id]);

  return sendSuccess(res, null, 'Password updated successfully');
});

// POST /api/auth/forgot-password
export const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) throw new ApiError(400, 'Enter a valid email address');

  const [rows] = await pool.query(`SELECT id, email FROM users WHERE email = ?`, [email]);
  if (!rows.length) {
    return sendSuccess(
      res,
      { expiresInMinutes: 15 },
      'If an account exists for that email, a reset code has been generated.',
    );
  }

  const resetCode = crypto.randomBytes(3).toString('hex').toUpperCase();
  const tokenHash = hashResetCode(resetCode);

  await pool.query(
    `UPDATE users
        SET reset_token_hash = ?,
            reset_token_expires_at = DATE_ADD(NOW(), INTERVAL 15 MINUTE)
      WHERE id = ?`,
    [tokenHash, rows[0].id],
  );

  console.log(`[auth] Password reset code for ${email}: ${resetCode} (valid 15m)`);

  const payload =
    process.env.NODE_ENV !== 'production'
      ? { resetCode, expiresInMinutes: 15 }
      : { expiresInMinutes: 15 };

  return sendSuccess(res, payload, 'Password reset code generated.');
});

// POST /api/auth/reset-password
export const resetPassword = asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const code = String(req.body?.code || '').trim().toUpperCase();
  const newPassword = String(req.body?.newPassword || '');

  const errors = [];
  if (!EMAIL_RE.test(email)) errors.push('Valid email is required');
  if (!code || code.length < 4) errors.push('Reset code is required');
  const pwdError = validatePassword(newPassword);
  if (pwdError) errors.push(pwdError);
  if (errors.length) throw new ApiError(400, errors.join(' • '));

  const tokenHash = hashResetCode(code);
  const [rows] = await pool.query(
    `SELECT id FROM users
      WHERE email = ?
        AND reset_token_hash = ?
        AND reset_token_expires_at > NOW()`,
    [email, tokenHash],
  );
  if (!rows.length) {
    throw new ApiError(400, 'Invalid or expired reset code');
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await pool.query(
    `UPDATE users
        SET password_hash = ?,
            reset_token_hash = NULL,
            reset_token_expires_at = NULL
      WHERE id = ?`,
    [passwordHash, rows[0].id],
  );

  return sendSuccess(res, null, 'Password has been reset. You can now sign in.');
});
