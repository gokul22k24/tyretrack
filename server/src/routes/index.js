import { Router } from 'express';
import { isDbConnected } from '../config/db.js';
import vehicleRoutes from './vehicle.routes.js';
import tyreRoutes from './tyre.routes.js';
import serviceRoutes from './service.routes.js';
import alertRoutes from './alert.routes.js';
import dashboardRoutes from './dashboard.routes.js';

const router = Router();

// Lightweight health probe used by the frontend status pill.
router.get('/health', (req, res) => {
  const dbOk = isDbConnected();
  res.status(dbOk ? 200 : 503).json({
    success: true,
    data: {
      status: dbOk ? 'ok' : 'degraded',
      database: dbOk ? 'connected' : 'disconnected',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

router.use('/dashboard', dashboardRoutes);
router.use('/vehicles', vehicleRoutes);
router.use('/tyres', tyreRoutes);
router.use('/services', serviceRoutes);
router.use('/alerts', alertRoutes);

export default router;
