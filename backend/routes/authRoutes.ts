import { Router } from 'express';
import { getMe, login, logout, register, updatePassword } from '../controllers/authController.ts';
import { authenticate } from '../middleware/authMiddleware.ts';
import {
  loginValidator,
  registerValidator,
  updatePasswordValidator,
  validateRequest,
} from '../validators/validators.ts';

const router = Router();

router.post('/register', registerValidator, validateRequest, register);
router.post('/login', loginValidator, validateRequest, login);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);
router.put('/password', authenticate, updatePasswordValidator, validateRequest, updatePassword);

export default router;
