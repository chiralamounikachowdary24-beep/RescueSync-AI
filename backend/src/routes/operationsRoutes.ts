import { Router } from 'express';
import {
  getPublicOverview,
  getDashboardStats,
  getWeather,
  listRoadblocks,
  createRoadblock,
  listHazardZones,
  listNotifications,
  markNotificationRead,
  listAuditLogs,
  generateReport,
  listReports,
  getSystemHealth,
} from '../controllers/operationsController';
import { authenticate, requireRoles } from '../middleware/auth';

const router = Router();
router.get('/public-overview', getPublicOverview);
router.use(authenticate);

router.get('/dashboard', getDashboardStats);
router.get('/weather', getWeather);
router.get('/roadblocks', listRoadblocks);
router.post('/roadblocks', createRoadblock);
router.get('/hazard-zones', listHazardZones);
router.get('/notifications', listNotifications);
router.patch('/notifications/:id/read', markNotificationRead);
router.get('/audit-logs', requireRoles('super_admin', 'coordinator'), listAuditLogs);
router.get('/reports', requireRoles('super_admin', 'coordinator'), listReports);
router.post('/reports/generate', requireRoles('super_admin', 'coordinator'), generateReport);
router.get('/system-health', requireRoles('super_admin', 'coordinator'), getSystemHealth);

export default router;
