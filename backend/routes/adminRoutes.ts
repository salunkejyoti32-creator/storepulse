import { Router } from 'express';
import {
  createStore,
  createUser,
  getDashboardStats,
  getStoreOwners,
  getStores,
  getUserDetails,
  getUsers,
} from '../controllers/adminController.ts';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.ts';
import {
  adminCreateStoreValidator,
  adminCreateUserValidator,
  idParamValidator,
  validateRequest,
} from '../validators/validators.ts';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/users', getUsers);
router.post('/users', adminCreateUserValidator, validateRequest, createUser);
router.get('/users/:id', idParamValidator, validateRequest, getUserDetails);
router.get('/store-owners', getStoreOwners);
router.get('/stores', getStores);
router.post('/stores', adminCreateStoreValidator, validateRequest, createStore);

export default router;
