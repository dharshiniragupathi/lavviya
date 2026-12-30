import { Router } from 'express';
import {
  getCurrentUser,
  login,
  logout,
  register,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/securityMiddleware.js';
import {
  validateLoginInput,
  validateRegisterInput,
} from '../validators/authValidator.js';

const router = Router();

router.post('/register', authLimiter, validateRegisterInput, register);
router.post('/login', authLimiter, validateLoginInput, login);
router.post('/logout', protect, logout);
router.get('/me', protect, getCurrentUser);

export default router;
