import { Router } from 'express';
import { validateCouponCode } from '../controllers/couponController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';
import { checkoutLimiter } from '../middleware/securityMiddleware.js';

const router = Router();

router.post('/validate', checkoutLimiter, optionalAuth, validateCouponCode);

export default router;

