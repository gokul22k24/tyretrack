import { Router } from 'express';
import { isDbConnected } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import authRoutes from './auth.routes.js';
import vehicleRoutes from './vehicle.routes.js';
import tyreRoutes from './tyre.routes.js';
import serviceRoutes from './service.routes.js';
import alertRoutes from './alert.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import aiRoutes from './ai.routes.js';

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

// Public auth endpoints
router.use('/auth', authRoutes);

// Protected fleet & tyre endpoints (JWT required)
router.use('/dashboard', requireAuth, dashboardRoutes);
router.use('/vehicles', requireAuth, vehicleRoutes);
router.use('/tyres', requireAuth, tyreRoutes);
router.use('/services', requireAuth, serviceRoutes);
router.use('/alerts', requireAuth, alertRoutes);
router.use('/ai', requireAuth, aiRoutes);

export default router;
