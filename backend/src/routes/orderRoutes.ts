import { Router } from 'express';
import {
  listOrders,
  createOrder,
  approveOrder,
  rejectOrCancelOrder,
  supplierConfirmOrder,
  assignDriverAndVehicle,
  updateDeliveryProgress,
  listDeliveries,
} from '../controllers/orderController';
import { authenticate, requireRoles } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/', listOrders);
router.post('/', requireRoles('super_admin', 'coordinator'), createOrder);
router.post('/:id/approve', requireRoles('super_admin', 'coordinator'), approveOrder);
router.post('/:id/reject', requireRoles('super_admin', 'coordinator', 'supplier'), rejectOrCancelOrder);
router.post('/:id/supplier-confirm', requireRoles('super_admin', 'coordinator', 'supplier'), supplierConfirmOrder);
router.post('/:id/assign-driver', requireRoles('super_admin', 'coordinator'), assignDriverAndVehicle);

router.get('/deliveries/all', listDeliveries);
router.patch('/deliveries/:deliveryId', requireRoles('super_admin', 'coordinator', 'driver'), updateDeliveryProgress);

export default router;
