import { Router } from 'express';
import {
  listEmergencies,
  getEmergencyById,
  createEmergency,
  updateEmergency,
  deleteEmergency,
} from '../controllers/emergencyController';
import { authenticate, requireRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.get('/', listEmergencies);
router.get('/:id', getEmergencyById);
router.post('/', requireRoles('super_admin', 'coordinator'), createEmergency);
router.patch('/:id', requireRoles('super_admin', 'coordinator'), updateEmergency);
router.delete('/:id', requireRoles('super_admin'), deleteEmergency);

export default router;
