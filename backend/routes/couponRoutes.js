import { Router } from 'express';
import { validateCouponCode } from '../controllers/couponController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/validate', optionalAuth, validateCouponCode);

export default router;

