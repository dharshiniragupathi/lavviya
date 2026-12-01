import { Router } from 'express';
import { getCategories } from '../controllers/categoryController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', optionalAuth, getCategories);

export default router;
