import { Router } from 'express';
import { getMediaPreview } from '../controllers/mediaController.js';

const router = Router();

router.get('/preview', getMediaPreview);

export default router;
