import { Router } from 'express';
import {
  getAdminDashboard,
  getAdminInventory,
  getAdminInventoryHistory,
  getAdminOrderById,
  getAdminOrders,
  patchAdminOrderPacking,
  patchAdminOrderStatus,
} from '../controllers/adminController.js';
import {
  createAdminCategory,
  deleteAdminCategory,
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
  getAdminProductById,
  reorderAdminProductImages,
  replaceAdminProductImage,
  updateAdminProduct,
  updateAdminProductStock,
  uploadAdminProductImages,
} from '../controllers/productController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';
import {
  uploadMultipleImages,
  uploadSingleImage,
  validateImageSignatures,
} from '../middleware/uploadMiddleware.js';
import { validateCategoryInput } from '../validators/categoryValidator.js';
import { validateProductInput } from '../validators/productValidator.js';

const router = Router();

router.use(protect, requireAdmin);

// Admin Dashboard, Inventory & Order Routes
router.get('/dashboard', getAdminDashboard);
router.get('/inventory', getAdminInventory);
router.get('/inventory/history', getAdminInventoryHistory);
router.get('/orders', getAdminOrders);
router.get('/orders/:id', getAdminOrderById);
router.patch('/orders/:id/status', patchAdminOrderStatus);
router.patch('/orders/:id/packing', patchAdminOrderPacking);

// Admin Category Routes
router.post(
  '/categories',
  uploadSingleImage,
  validateImageSignatures,
  validateCategoryInput(false),
  createAdminCategory
);
router.put(
  '/categories/:id',
  uploadSingleImage,
  validateImageSignatures,
  validateCategoryInput(true),
  updateAdminCategory
);
router.delete('/categories/:id', deleteAdminCategory);

// Admin Product Routes
router.get('/products/:id', getAdminProductById);
router.post(
  '/products',
  uploadMultipleImages,
  validateImageSignatures,
  validateProductInput(false),
  createAdminProduct
);
router.put(
  '/products/:id',
  uploadMultipleImages,
  validateImageSignatures,
  validateProductInput(true),
  updateAdminProduct
);
router.patch('/products/:id/stock', updateAdminProductStock);
router.delete('/products/:id', deleteAdminProduct);

// Admin Product Image Management
router.post(
  '/products/:id/images',
  uploadMultipleImages,
  validateImageSignatures,
  uploadAdminProductImages
);
router.put('/products/:id/images/reorder', reorderAdminProductImages);
router.put(
  '/products/:id/images/replace',
  uploadSingleImage,
  validateImageSignatures,
  replaceAdminProductImage
);
router.delete('/products/:id/images', deleteAdminProductImage);

// Admin Standalone Cloudinary Media Management
router.post('/media/upload', uploadMultipleImages, validateImageSignatures, uploadAdminMedia);
router.put('/media/replace', uploadSingleImage, validateImageSignatures, replaceAdminMedia);
router.delete('/media', deleteAdminMedia);

export default router;
