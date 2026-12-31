import { pool } from '../config/db.js';
import { asyncHandler, ApiError, toNumber } from '../utils/http.js';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_CONDITIONS = new Set(['good', 'monitor', 'replace_soon', 'critical', 'uncertain']);
const ALLOWED_CONFIDENCE = new Set(['low', 'medium', 'high']);

function getAiConfig() {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  const model = String(process.env.GEMINI_MODEL || 'gemini-2.0-flash').trim();
  return { apiKey, model, configured: Boolean(apiKey) };
}

// GET /api/ai/status
export const aiStatus = asyncHandler(async (req, res) => {
  const { configured, model } = getAiConfig();
  res.json({
    success: true,
    data: {
      configured,
      provider: 'gemini',
      model,
    },
  });
});

// GET /api/ai/analyses
export const listAnalyses = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT a.*, v.name AS vehicle_name, v.plate AS plate,
            t.position AS position, t.brand AS brand, t.model AS tyre_model
       FROM tyre_photo_analyses a
       LEFT JOIN vehicles v ON v.id = a.vehicle_id
       LEFT JOIN tyres t ON t.id = a.tyre_id
      ORDER BY a.created_at DESC, a.id DESC
      LIMIT 50`,
  );
  res.json({ success: true, data: rows });
});

// POST /api/ai/analyze-tyre
export const analyzeTyrePhoto = asyncHandler(async (req, res) => {
  const { apiKey, model, configured } = getAiConfig();
  if (!configured) {
    throw new ApiError(
      503,
      'AI tread analysis is not configured. Set GEMINI_API_KEY in server/.env to enable real vision analysis. Fake or simulated results are never generated.',
    );
  }

  const mimeType = String(req.body?.mimeType || '').trim().toLowerCase();
  const fileName = String(req.body?.fileName || 'tyre-photo').trim().slice(0, 160);
  const rawBase64 = String(req.body?.imageBase64 || '').replace(/^data:[^;]+;base64,/, '').trim();
  const tyreId = toNumber(req.body?.tyreId, null);

  if (!ALLOWED_MIME.has(mimeType)) {
    throw new ApiError(400, 'Unsupported image type. Upload a JPEG, PNG, or WebP photo.');
  }
  if (!rawBase64) {
    throw new ApiError(400, 'Image data is required.');
  }
  // Rough decoded size check (~7 MB max)
  if (rawBase64.length > 9_500_000) {
    throw new ApiError(400, 'Image is too large. Maximum size is 7 MB.');
  }

  let vehicleId = null;
  if (tyreId) {
    const [tyres] = await pool.query(`SELECT id, vehicle_id FROM tyres WHERE id = ?`, [tyreId]);
    if (!tyres.length) throw new ApiError(404, 'Selected tyre not found');
    vehicleId = tyres[0].vehicle_id;
  }

  const prompt = [
    'You are an automotive tyre inspection assistant analyzing a user-uploaded photograph.',
    'Be strictly honest and conservative. Never guess measurements as exact facts when no physical depth gauge or reference scale is visible.',
    'Return ONLY valid JSON with these exact keys:',
    '{',
    '  "is_tyre_tread": boolean,',
    '  "estimated_condition": "good" | "monitor" | "replace_soon" | "critical" | "uncertain",',
    '  "estimated_tread_range_mm": string | null,',
    '  "confidence_pct": integer (0-100),',
    '  "confidence_level": "low" | "medium" | "high",',
    '  "observations": string,',
    '  "limitations": string',
    '}',
    'Rules:',
    '- If the photo does not clearly show a tyre tread, set "is_tyre_tread": false, "estimated_condition": "uncertain", "estimated_tread_range_mm": null, "confidence_pct" <= 25, "confidence_level": "low", and explain in "observations" and "limitations".',
    '- In "limitations", always mention visual constraints (angle, lighting, shadows, dirt, and lack of a physical tread depth gauge).',
  ].join('\n');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let apiRes;
  try {
    apiRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: rawBase64 } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });
  } catch (err) {
    throw new ApiError(502, `Could not reach AI vision service: ${err.message}`);
  }

  if (!apiRes.ok) {
    const errText = await apiRes.text().catch(() => '');
    throw new ApiError(
      502,
      `AI vision service returned HTTP ${apiRes.status}. ${errText.slice(0, 200)}`.trim(),
    );
  }

  const body = await apiRes.json();
  const rawText = body?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new ApiError(502, 'AI vision service returned an empty response.');
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new ApiError(502, 'AI vision service returned invalid JSON.');
  }

  const isTyreTread = Boolean(parsed.is_tyre_tread);
  const condition = ALLOWED_CONDITIONS.has(parsed.estimated_condition)
    ? parsed.estimated_condition
    : 'uncertain';
  const confidencePct = Math.min(100, Math.max(0, Math.round(Number(parsed.confidence_pct) || 0)));
  const confidenceLevel = ALLOWED_CONFIDENCE.has(parsed.confidence_level)
    ? parsed.confidence_level
    : confidencePct >= 75
      ? 'high'
      : confidencePct >= 45
        ? 'medium'
        : 'low';
  const treadRange = parsed.estimated_tread_range_mm
    ? String(parsed.estimated_tread_range_mm).slice(0, 40)
    : null;
  const observations = String(parsed.observations || 'No observations returned.').trim();
  const limitations = String(
    parsed.limitations ||
      'Photo-based visual inspection cannot replace a physical tread depth gauge.',
  ).trim();

  const [result] = await pool.query(
    `INSERT INTO tyre_photo_analyses
      (vehicle_id, tyre_id, file_name, mime_type, provider, model, is_tyre_tread,
       estimated_condition, estimated_tread_range_mm, confidence_pct, confidence_level,
       observations, limitations)
     VALUES (?, ?, ?, ?, 'gemini', ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      vehicleId,
      tyreId,
      fileName,
      mimeType,
      model,
      isTyreTread ? 1 : 0,
      condition,
      treadRange,
      confidencePct,
      confidenceLevel,
      observations,
      limitations,
    ],
  );

  const [rows] = await pool.query(
    `SELECT a.*, v.name AS vehicle_name, v.plate AS plate,
            t.position AS position, t.brand AS brand, t.model AS tyre_model
       FROM tyre_photo_analyses a
       LEFT JOIN vehicles v ON v.id = a.vehicle_id
       LEFT JOIN tyres t ON t.id = a.tyre_id
      WHERE a.id = ?`,
    [result.insertId],
  );

  res.status(201).json({
    success: true,
    message: 'AI tread analysis complete',
    data: rows[0],
  });
});
