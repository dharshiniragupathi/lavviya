import { Router } from 'express';
import {
  createAdminCategory,
  updateAdminCategory,
} from '../controllers/categoryController.js';
import {
  deleteAdminMedia,
  replaceAdminMedia,
  uploadAdminMedia,
} from '../controllers/mediaController.js';
import {
  createAdminProduct,
  deleteAdminProduct,
  deleteAdminProductImage,
  replaceAdminProductImage,
  updateAdminProduct,
  uploadAdminProductImages,
} from '../controllers/productController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';
import {
  uploadMultipleImages,
  uploadSingleImage,
} from '../middleware/uploadMiddleware.js';
import { validateCategoryInput } from '../validators/categoryValidator.js';
import { validateProductInput } from '../validators/productValidator.js';

const router = Router();

router.use(protect, requireAdmin);

// Admin Category Routes
router.post(
  '/categories',
  uploadSingleImage,
  validateCategoryInput(false),
  createAdminCategory
);
router.put(
  '/categories/:id',
  uploadSingleImage,
  validateCategoryInput(true),
  updateAdminCategory
);

// Admin Product Routes
router.post(
  '/products',
  uploadMultipleImages,
  validateProductInput(false),
  createAdminProduct
);
router.put(
  '/products/:id',
  uploadMultipleImages,
  validateProductInput(true),
  updateAdminProduct
);
router.delete('/products/:id', deleteAdminProduct);

// Admin Product Image Management
router.post(
  '/products/:id/images',
  uploadMultipleImages,
  uploadAdminProductImages
);
router.put(
  '/products/:id/images/replace',
  uploadSingleImage,
  replaceAdminProductImage
);
router.delete('/products/:id/images', deleteAdminProductImage);

// Admin Standalone Cloudinary Media Management
router.post('/media/upload', uploadMultipleImages, uploadAdminMedia);
router.put('/media/replace', uploadSingleImage, replaceAdminMedia);
router.delete('/media', deleteAdminMedia);

export default router;
