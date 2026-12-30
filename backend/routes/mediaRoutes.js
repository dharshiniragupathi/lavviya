import { Router } from 'express';
import { getMediaPreview } from '../controllers/mediaController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/preview', protect, requireAdmin, getMediaPreview);

export default router;
