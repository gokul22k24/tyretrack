/**
 * Pure domain logic for TyreTrack:
 *  - tyre / vehicle health scoring
 *  - alert derivation from tyre wear, pressure, age and rotation intervals
 *
 * Keeping this free of SQL makes the rules easy to reason about and test.
 */

export const LEGAL_TREAD_MM = 1.6;
const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;
const PSI_PER_BAR = 14.5037738;

export function psiToBar(psi) {
  const n = Number(psi);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n * (1 / PSI_PER_BAR) * 100) / 100;
}

export function barToPsi(bar) {
  const n = Number(bar);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n * PSI_PER_BAR * 10) / 10;
}

export function pressureStatus(pressurePsi, targetPsi) {
  const p = Number(pressurePsi || 0);
  const t = Number(targetPsi || 0);
  if (!(p > 0) || !(t > 0)) return 'unknown';
  const diff = p - t;
  if (diff <= -3) return 'low';
  if (diff >= 3) return 'high';
  return 'normal';
}

export function treadCondition(treadMm) {
  const mm = Number(treadMm);
  if (!Number.isFinite(mm)) return 'good';
  if (mm <= LEGAL_TREAD_MM) return 'critical';
  if (mm < 3.0) return 'replace_soon';
  if (mm < 5.0) return 'monitor';
  return 'good';
}

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function yearsBetween(dateValue, now = new Date()) {
  if (!dateValue) return 0;
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return 0;
  return (now.getTime() - d.getTime()) / MS_PER_YEAR;
}

/**
 * Health of a single tyre, 0..100.
 * Starts from tread depth relative to the original depth, then penalises
 * incorrect pressure and old age.
 */
export function tyreHealth(tyre) {
  if (!tyre || tyre.status === 'retired') return null;

  const initial = Math.max(num(tyre.initial_tread_mm, 8), LEGAL_TREAD_MM);
  const current = Math.max(num(tyre.current_tread_mm, initial), 0);
  let score = (current / initial) * 100;

  const target = num(tyre.target_pressure_psi, 0);
  const pressure = num(tyre.last_pressure_psi, 0);
  if (target > 0 && pressure > 0) {
    const diff = Math.abs(pressure - target);
    if (diff > 6) score -= 14;
    else if (diff > 3) score -= 7;
  }

  const ageYears = yearsBetween(tyre.manufactured_at || tyre.installed_at);
  if (ageYears > 6) score -= 12;
  else if (ageYears > 5) score -= 6;

  return Math.round(Math.min(100, Math.max(0, score)));
}

/** Average health across a vehicle's active tyres. */
export function vehicleHealth(tyres) {
  const active = (tyres || []).filter((t) => t.status === 'active');
  if (active.length === 0) return null;
  const scores = active.map(tyreHealth).filter((s) => s !== null);
  if (scores.length === 0) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

function severityRank(severity) {
  return { critical: 0, high: 1, warning: 2, info: 3 }[severity] ?? 4;
}

/**
 * Build the full alert list for the fleet.
 *
 * @param {Array} vehicles
 * @param {Array} tyres  rows joined with vehicle_name / plate
 * @param {Map<number,{odometer_km:number,performed_at:string}>} lastRotationByVehicle
 */
export function buildAlerts(vehicles, tyres, lastRotationByVehicle) {
  const alerts = [];
  const vehicleById = new Map(vehicles.map((v) => [v.id, v]));

  for (const tyre of tyres) {
    if (tyre.status === 'retired') continue;
    const vehicle = vehicleById.get(tyre.vehicle_id);
    const vehicleName = tyre.vehicle_name || vehicle?.name || `Vehicle #${tyre.vehicle_id}`;
    const base = {
      vehicleId: tyre.vehicle_id,
      vehicleName,
      plate: tyre.plate || vehicle?.plate || '',
      tyreId: tyre.id,
      position: tyre.position,
    };

    const tread = num(tyre.current_tread_mm, 8);

    if (tread <= LEGAL_TREAD_MM) {
      alerts.push({
        ...base,
        id: `tread-critical-${tyre.id}`,
        severity: 'critical',
        category: 'tread',
        title: 'Tyre at legal tread limit',
        message: `${tyre.brand} ${tyre.model || ''} (${tyre.position || 'unassigned'}) measures ${tread.toFixed(1)} mm — at/below the ${LEGAL_TREAD_MM} mm legal minimum. Replace before driving.`,
        action: { label: 'View tyre', to: `/tyres?vehicle=${tyre.vehicle_id}` },
      });
    } else if (tread < 3.0) {
      alerts.push({
        ...base,
        id: `tread-high-${tyre.id}`,
        severity: 'high',
        category: 'tread',
        title: 'Tyre replacement due soon',
        message: `${tyre.brand} ${tyre.model || ''} (${tyre.position || 'unassigned'}) has only ${tread.toFixed(1)} mm of tread. Plan replacement within ~1,000 km.`,
        action: { label: 'View tyre', to: `/tyres?vehicle=${tyre.vehicle_id}` },
      });
    } else if (tread < 4.0) {
      alerts.push({
        ...base,
        id: `tread-warn-${tyre.id}`,
        severity: 'warning',
        category: 'tread',
        title: 'Tread wearing faster',
        message: `${tyre.position || 'Tyre'} tread is ${tread.toFixed(1)} mm. Monitor weekly and consider rotation.`,
        action: { label: 'View tyre', to: `/tyres?vehicle=${tyre.vehicle_id}` },
      });
    }

    const target = num(tyre.target_pressure_psi, 0);
    const pressure = num(tyre.last_pressure_psi, 0);
    if (target > 0 && pressure > 0) {
      const diff = pressure - target;
      const pBar = psiToBar(pressure).toFixed(2);
      const tBar = psiToBar(target).toFixed(2);
      if (diff <= -3) {
        alerts.push({
          ...base,
          id: `pressure-${tyre.id}`,
          severity: Math.abs(diff) >= 6 ? 'high' : 'warning',
          category: 'pressure',
          title: 'Low tyre pressure',
          message: `${tyre.position || 'Tyre'} is at ${pressure.toFixed(1)} psi (${pBar} bar) vs recommended ${target.toFixed(1)} psi (${tBar} bar) — ${diff.toFixed(1)} psi low.`,
          action: { label: 'Record pressure', to: `/tyres?vehicle=${tyre.vehicle_id}` },
        });
      } else if (diff >= 3) {
        alerts.push({
          ...base,
          id: `pressure-${tyre.id}`,
          severity: Math.abs(diff) >= 6 ? 'high' : 'warning',
          category: 'pressure',
          title: 'High tyre pressure',
          message: `${tyre.position || 'Tyre'} is at ${pressure.toFixed(1)} psi (${pBar} bar) vs recommended ${target.toFixed(1)} psi (${tBar} bar) — +${diff.toFixed(1)} psi high.`,
          action: { label: 'Record pressure', to: `/tyres?vehicle=${tyre.vehicle_id}` },
        });
      }
    }

    const ageYears = yearsBetween(tyre.manufactured_at || tyre.installed_at);
    if (ageYears >= 6) {
      alerts.push({
        ...base,
        id: `age-${tyre.id}`,
        severity: 'warning',
        category: 'age',
        title: 'Aged tyre — inspect closely',
        message: `${tyre.brand} ${tyre.model || ''} is ~${ageYears.toFixed(1)} years old (DOT ${tyre.dot_code || 'n/a'}). Rubber hardens with age even if tread remains.`,
        action: { label: 'View tyre', to: `/tyres?vehicle=${tyre.vehicle_id}` },
      });
    }
  }

  // Vehicle-level rotation interval.
  for (const vehicle of vehicles) {
    if (vehicle.is_archived) continue;
    const interval = num(vehicle.rotation_interval_km, 10000);
    const odo = num(vehicle.odometer_km, 0);
    const last = lastRotationByVehicle?.get(vehicle.id);
    const lastOdo = last ? num(last.odometer_km, 0) : 0;
    const since = Math.max(0, odo - lastOdo);

    if (last && since >= interval) {
      alerts.push({
        id: `rotation-${vehicle.id}`,
        vehicleId: vehicle.id,
        vehicleName: vehicle.name,
        plate: vehicle.plate || '',
        tyreId: null,
        position: null,
        severity: 'warning',
        category: 'rotation',
        title: 'Tyre rotation overdue',
        message: `${vehicle.name} has covered ${since.toLocaleString('en-IN')} km since its last rotation (interval ${interval.toLocaleString('en-IN')} km).`,
        action: { label: 'Log rotation', to: `/services?new=1&vehicle=${vehicle.id}&type=rotation` },
      });
    }
  }

  return alerts.sort((a, b) => {
    const rank = severityRank(a.severity) - severityRank(b.severity);
    if (rank !== 0) return rank;
    return (b.vehicleId || 0) - (a.vehicleId || 0);
  });
}

/** Bucket active tyres by tread depth for the dashboard chart. */
export function treadDistribution(tyres) {
  const buckets = [
    { key: 'good', label: 'Good (≥ 5 mm)', min: 5, max: Infinity, count: 0, tone: 'emerald' },
    { key: 'worn', label: 'Worn (3–5 mm)', min: 3, max: 5, count: 0, tone: 'amber' },
    { key: 'replace', label: 'Replace (< 3 mm)', min: -Infinity, max: 3, count: 0, tone: 'rose' },
  ];
  for (const t of tyres) {
    if (t.status === 'retired') continue;
    const tread = num(t.current_tread_mm, 0);
    const bucket = buckets.find((b) => tread >= b.min && tread < b.max);
    if (bucket) bucket.count += 1;
  }
  return buckets;
}

/** Sum service cost per month for the last N months (including current). */
export function monthlySpend(logs, months = 6, now = new Date()) {
  const result = [];
  const cursor = new Date(now.getFullYear(), now.getMonth(), 1);
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(cursor.getFullYear(), cursor.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    result.push({ key, label: d.toLocaleString('en-US', { month: 'short' }), cost: 0, count: 0 });
  }
  const index = new Map(result.map((r) => [r.key, r]));
  for (const log of logs) {
    const performed = String(log.performed_at || '').slice(0, 7);
    const bucket = index.get(performed);
    if (bucket) {
      bucket.cost += num(log.cost, 0);
      bucket.count += 1;
    }
  }
  for (const r of result) r.cost = Math.round(r.cost);
  return result;
}
