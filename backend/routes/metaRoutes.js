import { Router } from 'express';
import { getProductFeedCsv } from '../controllers/metaController.js';

const router = Router();

router.get('/product-feed.csv', getProductFeedCsv);

export default router;
