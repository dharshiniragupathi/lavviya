import { Router } from 'express';
import accountRoutes from './accountRoutes.js';
import adminRoutes from './adminRoutes.js';
import authRoutes from './authRoutes.js';
import cartRoutes from './cartRoutes.js';
import categoryRoutes from './categoryRoutes.js';
import checkoutRoutes from './checkoutRoutes.js';
import couponRoutes from './couponRoutes.js';
import healthRoutes from './healthRoutes.js';
import mediaRoutes from './mediaRoutes.js';
import metaRoutes from './metaRoutes.js';
import paymentRoutes from './paymentRoutes.js';
import productRoutes from './productRoutes.js';
import { requireDatabase } from '../middleware/requireDatabase.js';

const router = Router();

router.use('/health', healthRoutes);
router.use(requireDatabase);
router.use('/auth', authRoutes);
router.use('/account', accountRoutes);
router.use('/cart', cartRoutes);
router.use('/coupons', couponRoutes);
router.use('/checkout', checkoutRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/media', mediaRoutes);
router.use('/meta', metaRoutes);
router.use('/payments', paymentRoutes);
router.use('/admin', adminRoutes);

export default router;
