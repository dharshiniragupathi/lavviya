import {
  createRazorpayOrderForCheckout,
  handleRazorpayWebhook,
  recordRazorpayFailure,
  verifyAndCaptureRazorpayPayment,
} from '../services/paymentService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createRazorpayOrder = asyncHandler(async (req, res) => {
  const { orderId, email } = req.body || {};
  const data = await createRazorpayOrderForCheckout({
    orderId,
    user: req.user || null,
    email,
  });

  res.status(200).json({
    success: true,
    data,
  });
});

export const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const {
    orderId,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    email,
  } = req.body || {};

  const result = await verifyAndCaptureRazorpayPayment({
    orderId,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    user: req.user || null,
    email,
  });

  res.status(200).json({
    success: true,
    message: result.alreadyVerified
      ? 'Payment already verified'
      : 'Payment verified and order confirmed',
    data: {
      order: result.order,
    },
  });
});

export const reportRazorpayFailure = asyncHandler(async (req, res) => {
  const { orderId, razorpayOrderId, reason, email } = req.body || {};
  const order = await recordRazorpayFailure({
    orderId,
    razorpayOrderId,
    reason,
    user: req.user || null,
    email,
  });

  res.status(200).json({
    success: true,
    data: { order },
  });
});

export const razorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const result = await handleRazorpayWebhook({
    rawBody: req.rawBody,
    signature,
  });

  res.status(200).json({
    success: true,
    ...result,
  });
});
