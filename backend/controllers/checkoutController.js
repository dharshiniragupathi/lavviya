import {
  abandonPendingCheckoutOrder,
  getCheckoutSessionOrder,
  prepareCheckoutOrder,
} from '../services/checkoutService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const prepareOrder = asyncHandler(async (req, res) => {
  const { order, isDuplicate } = await prepareCheckoutOrder({
    user: req.user || null,
    body: req.body || {},
  });

  res.status(isDuplicate ? 200 : 201).json({
    success: true,
    message: isDuplicate
      ? 'Existing pending order retrieved'
      : 'Order prepared and stock reserved for payment',
    data: {
      order,
      isDuplicate,
    },
  });
});

export const getCheckoutSession = asyncHandler(async (req, res) => {
  const result = await getCheckoutSessionOrder({
    orderId: req.params.orderId,
    user: req.user || null,
    email: req.query.email || '',
  });

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const abandonOrder = asyncHandler(async (req, res) => {
  const order = await abandonPendingCheckoutOrder({
    orderId: req.params.orderId,
    user: req.user || null,
    email: req.body?.email || req.query?.email,
  });

  res.status(200).json({
    success: true,
    message: 'Checkout cancelled and inventory reservation released',
    data: { order },
  });
});

