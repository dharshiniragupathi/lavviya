import { Router } from 'express';
import {
  getProductDetails,
  getProducts,
} from '../controllers/productController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', optionalAuth, getProducts);
router.get('/:slug', optionalAuth, getProductDetails);

export default router;
