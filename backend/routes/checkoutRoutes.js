import { Router } from 'express';
import {
  abandonOrder,
  getCheckoutSession,
  prepareOrder,
} from '../controllers/checkoutController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';
import { checkoutLimiter } from '../middleware/securityMiddleware.js';

const router = Router();

router.post('/prepare', checkoutLimiter, optionalAuth, prepareOrder);
router.get('/:orderId', optionalAuth, getCheckoutSession);
router.post('/:orderId/abandon', checkoutLimiter, optionalAuth, abandonOrder);

export default router;

