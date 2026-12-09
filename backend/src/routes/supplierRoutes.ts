import { Router } from 'express';
import {
  listSuppliers,
  listWarehouses,
  createWarehouse,
  listInventory,
  upsertInventory,
} from '../controllers/supplierController';
import { authenticate, requireRoles } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/', listSuppliers);
router.get('/warehouses', listWarehouses);
router.post('/warehouses', requireRoles('super_admin', 'coordinator', 'supplier'), createWarehouse);
router.get('/inventory', listInventory);
router.post('/inventory', requireRoles('super_admin', 'coordinator', 'supplier'), upsertInventory);

export default router;
