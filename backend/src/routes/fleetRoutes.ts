import { Router } from 'express';
import {
  listVehicles,
  createVehicle,
  updateVehicleStatus,
  listDrivers,
  toggleDriverAvailability,
} from '../controllers/fleetController';
import { authenticate, requireRoles } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/vehicles', listVehicles);
router.post('/vehicles', requireRoles('super_admin', 'coordinator', 'driver'), createVehicle);
router.patch('/vehicles/:id', requireRoles('super_admin', 'coordinator', 'driver'), updateVehicleStatus);
router.get('/drivers', listDrivers);
router.patch('/drivers/availability', requireRoles('driver'), toggleDriverAvailability);

export default router;
