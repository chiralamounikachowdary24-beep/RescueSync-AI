import { Router } from 'express';
import {
  runEmergencyWorkflow,
  listWorkflows,
  getWorkflowExecutions,
  runOptimizationComparison,
  calculateRoutes,
  getPredictiveAnalytics,
  runSimulation,
  listSimulations,
  askAssistant,
} from '../controllers/aiBridgeController';
import { authenticate, requireRoles } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.post('/workflows/run/:emergencyId', requireRoles('super_admin', 'coordinator'), runEmergencyWorkflow);
router.get('/workflows', listWorkflows);
router.get('/workflows/:workflowId/executions', getWorkflowExecutions);

router.post('/optimize/compare', requireRoles('super_admin', 'coordinator'), runOptimizationComparison);
router.post('/routes/calculate', calculateRoutes);
router.post('/predict', getPredictiveAnalytics);
router.post('/simulation/run', requireRoles('super_admin', 'coordinator'), runSimulation);
router.get('/simulation', listSimulations);
router.post('/assistant', requireRoles('super_admin', 'coordinator'), askAssistant);

export default router;
