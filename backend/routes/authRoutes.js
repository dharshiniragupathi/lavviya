import { Router } from 'express';
import {
  getCurrentUser,
  login,
  logout,
  register,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  validateLoginInput,
  validateRegisterInput,
} from '../validators/authValidator.js';

const router = Router();

router.post('/register', validateRegisterInput, register);
router.post('/login', validateLoginInput, login);
router.post('/logout', protect, logout);
router.get('/me', protect, getCurrentUser);

export default router;
