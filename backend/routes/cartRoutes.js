import { Router } from 'express';
import {
  addCartItem,
  applyCartCoupon,
  deleteCartItem,
  emptyCart,
  getCart,
  mergeCart,
  patchCartItem,
  removeCartCoupon,
  validatePublicCart,
} from '../controllers/cartController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/validate', optionalAuth, validatePublicCart);

router.use(protect);
router.get('/', getCart);
router.post('/items', addCartItem);
router.patch('/items/:variantSku', patchCartItem);
router.delete('/items/:variantSku', deleteCartItem);
router.post('/merge', mergeCart);
router.post('/coupon', applyCartCoupon);
router.delete('/coupon', removeCartCoupon);
router.delete('/', emptyCart);

export default router;

