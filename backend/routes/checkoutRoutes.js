import { Router } from 'express';
import {
  abandonOrder,
  prepareOrder,
} from '../controllers/checkoutController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/prepare', optionalAuth, prepareOrder);
router.post('/:orderId/abandon', optionalAuth, abandonOrder);

export default router;

