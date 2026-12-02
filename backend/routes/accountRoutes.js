import { Router } from 'express';
import {
  createAddress,
  editAddress,
  listMyOrders,
  patchProfile,
  removeAddress,
} from '../controllers/accountController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.patch('/profile', patchProfile);
router.post('/addresses', createAddress);
router.put('/addresses/:addressId', editAddress);
router.delete('/addresses/:addressId', removeAddress);
router.get('/orders', listMyOrders);

export default router;

