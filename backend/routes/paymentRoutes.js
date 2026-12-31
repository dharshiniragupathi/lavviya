import { Router } from 'express';
import {
  createRazorpayOrder,
  razorpayWebhook,
  reportRazorpayFailure,
  verifyRazorpayPayment,
} from '../controllers/paymentController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';
import { checkoutLimiter } from '../middleware/securityMiddleware.js';

const router = Router();

router.post('/razorpay/order', checkoutLimiter, optionalAuth, createRazorpayOrder);
router.post('/razorpay/verify', checkoutLimiter, optionalAuth, verifyRazorpayPayment);
router.post('/razorpay/failure', checkoutLimiter, optionalAuth, reportRazorpayFailure);
router.post('/razorpay/webhook', razorpayWebhook);

export default router;
