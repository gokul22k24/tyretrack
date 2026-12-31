import { pool } from '../config/db.js';
import { asyncHandler } from '../utils/http.js';
import {
  buildAlerts,
  treadDistribution,
  monthlySpend,
  vehicleHealth,
} from '../services/insights.service.js';
import { loadAlertContext } from './alert.controller.js';

// GET /api/dashboard/summary
export const dashboardSummary = asyncHandler(async (req, res) => {
  const { vehicles, tyres, lastRotationByVehicle } = await loadAlertContext();
  const alerts = buildAlerts(vehicles, tyres, lastRotationByVehicle);

  const [services] = await pool.query(
    `SELECT m.*, v.name AS vehicle_name, v.plate AS plate
       FROM maintenance_logs m
       JOIN vehicles v ON v.id = m.vehicle_id
      ORDER BY m.performed_at DESC, m.id DESC`,
  );

  const activeTyres = tyres.filter((t) => t.status === 'active');
  const retiredTyres = tyres.length - activeTyres.length;

  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const servicesThisMonth = services.filter((s) =>
    String(s.performed_at || '').startsWith(monthPrefix),
  ).length;

  const healthByVehicle = vehicles.map((v) => {
    const vehicleTyres = tyres.filter((t) => t.vehicle_id === v.id);
    const active = vehicleTyres.filter((t) => t.status === 'active');
    const treads = active.map((t) => Number(t.current_tread_mm));
    return {
      vehicleId: v.id,
      name: v.name,
      plate: v.plate || '',
      vehicleType: v.vehicle_type,
      odometerKm: v.odometer_km,
      isPrimary: !!v.is_primary,
      healthScore: vehicleHealth(vehicleTyres),
      activeTyres: active.length,
      avgTreadMm: treads.length
        ? Math.round((treads.reduce((a, b) => a + b, 0) / treads.length) * 10) / 10
        : null,
    };
  });

  const fleetHealthScores = healthByVehicle
    .map((h) => h.healthScore)
    .filter((s) => s !== null && s !== undefined);
  const fleetHealth = fleetHealthScores.length
    ? Math.round(fleetHealthScores.reduce((a, b) => a + b, 0) / fleetHealthScores.length)
    : null;

  const spend = monthlySpend(services, 6, now);
  const totalSpend6m = spend.reduce((sum, m) => sum + m.cost, 0);

  const alertCounts = alerts.reduce(
    (acc, a) => {
      acc[a.severity] = (acc[a.severity] || 0) + 1;
      return acc;
    },
    { critical: 0, high: 0, warning: 0, info: 0 },
  );

  res.json({
    success: true,
    data: {
      counts: {
        vehicles: vehicles.length,
        activeTyres: activeTyres.length,
        retiredTyres,
        servicesThisMonth,
        alerts: alerts.length,
        criticalAlerts: alertCounts.critical + alertCounts.high,
        fleetHealth,
        totalSpend6m,
      },
      alertCounts,
      treadDistribution: treadDistribution(tyres),
      monthlySpend: spend,
      healthByVehicle,
      topAlerts: alerts.slice(0, 5),
      recentServices: services.slice(0, 6),
    },
  });
});
