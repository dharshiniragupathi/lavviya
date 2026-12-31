import {
  getAdminOrderDetails,
  getDashboardSummary,
  listAdminOrders,
  listInventory,
  listInventoryHistory,
  updateAdminOrderPacking,
  updateAdminOrderStatus,
} from '../services/adminService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAdminDashboard = asyncHandler(async (req, res) => {
  const summary = await getDashboardSummary({
    lowStockThreshold: req.query.threshold,
  });

  res.status(200).json({
    success: true,
    data: summary,
  });
});

export const getAdminInventory = asyncHandler(async (req, res) => {
  const data = await listInventory({
    filter: req.query.filter,
    category: req.query.category,
    search: req.query.search,
    threshold: req.query.threshold,
  });

  res.status(200).json({
    success: true,
    data,
  });
});

export const getAdminInventoryHistory = asyncHandler(async (req, res) => {
  const data = await listInventoryHistory({
    productId: req.query.productId,
    search: req.query.search,
    page: req.query.page,
    limit: req.query.limit,
  });

  res.status(200).json({
    success: true,
    data,
  });
});

export const getAdminOrders = asyncHandler(async (req, res) => {
  const data = await listAdminOrders({
    orderStatus: req.query.orderStatus,
    paymentStatus: req.query.paymentStatus,
    search: req.query.search,
    page: req.query.page,
    limit: req.query.limit,
  });

  res.status(200).json({
    success: true,
    data,
  });
});

export const getAdminOrderById = asyncHandler(async (req, res) => {
  const order = await getAdminOrderDetails(req.params.id);
  res.status(200).json({
    success: true,
    data: { order },
  });
});

export const patchAdminOrderStatus = asyncHandler(async (req, res) => {
  const order = await updateAdminOrderStatus(req.params.id, req.body || {});

  res.status(200).json({
    success: true,
    message: 'Order updated successfully',
    data: {
      order,
    },
  });
});

export const patchAdminOrderPacking = asyncHandler(async (req, res) => {
  const order = await updateAdminOrderPacking(req.params.id, req.body || {});
  res.status(200).json({
    success: true,
    message: 'Packing & dispatch details saved',
    data: { order },
  });
});

