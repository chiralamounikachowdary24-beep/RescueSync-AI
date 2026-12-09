import { Router } from 'express';
import {
  register,
  login,
  getMe,
  listUsers,
  adminCreateUser,
  toggleUserStatus,
} from '../controllers/authController';
import { authenticate, requireRoles } from '../middleware/auth';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, getMe);
router.get('/users', authenticate, requireRoles('super_admin'), listUsers);
router.post('/users', authenticate, requireRoles('super_admin'), adminCreateUser);
router.patch('/users/:id/toggle', authenticate, requireRoles('super_admin'), toggleUserStatus);

export default router;
