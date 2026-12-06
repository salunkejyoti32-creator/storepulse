import { Router } from 'express';
import { getStoresForUser, submitRating, updateRating } from '../controllers/userController.ts';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.ts';
import { ratingValidator, validateRequest } from '../validators/validators.ts';

const router = Router();

router.use(authenticate, authorizeRoles('user'));

router.get('/stores', getStoresForUser);
router.post('/ratings', ratingValidator, validateRequest, submitRating);
router.put('/ratings', ratingValidator, validateRequest, updateRating);

export default router;
