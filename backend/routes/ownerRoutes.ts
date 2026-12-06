import { Router } from 'express';
import { getOwnerDashboard } from '../controllers/ownerController.ts';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.ts';

const router = Router();

router.use(authenticate, authorizeRoles('store_owner'));

router.get('/dashboard', getOwnerDashboard);

export default router;
