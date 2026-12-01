import { Router } from 'express';
import adminRoutes from './adminRoutes.js';
import authRoutes from './authRoutes.js';
import categoryRoutes from './categoryRoutes.js';
import healthRoutes from './healthRoutes.js';
import mediaRoutes from './mediaRoutes.js';
import productRoutes from './productRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/media', mediaRoutes);
router.use('/admin', adminRoutes);

export default router;
