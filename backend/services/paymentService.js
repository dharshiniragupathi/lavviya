import crypto from 'node:crypto';
import env from '../config/env.js';
import { getRazorpayClient } from '../config/razorpay.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { releaseOrderReservations } from './reservationService.js';

const verifyOrderAccess = (order, user, email) => {
  if (user) {
    const isOwner =
      order.customer && String(order.customer) === String(user._id);
    const sameEmail =
      order.customerSnapshot?.email?.toLowerCase() ===
      user.email?.toLowerCase();
    if (!isOwner && !sameEmail && user.role !== 'admin') {
      throw new ApiError(403, 'You are not authorized to pay for this order');
    }
    return;
  }

  if (
    !email ||
    order.customerSnapshot?.email?.toLowerCase() !== email.trim().toLowerCase()
  ) {
    throw new ApiError(403, 'Order email verification failed');
  }
};

const timingSafeCompare = (a, b) => {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const finalizePaidOrder = async ({
  orderId,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
}) => {
  // Atomic transition prevents duplicate stock deduction on concurrent verify + webhook
  const updatedOrder = await Order.findOneAndUpdate(
    { _id: orderId, paymentStatus: { $ne: 'paid' } },
    {
      $set: {
        paymentStatus: 'paid',
        orderStatus: 'confirmed',
      },
    },
    { new: true }
  );

  if (!updatedOrder) {
    const alreadyPaid = await Order.findById(orderId);
    return alreadyPaid;
  }

  for (const item of updatedOrder.items || []) {
    const product = await Product.findById(item.product);
    if (!product) continue;

    const variant = product.variants.find(
      (v) => v.sku === item.variantSku
    );
    if (variant) {
      variant.stockQuantity = Math.max(
        0,
        Number(variant.stockQuantity || 0) - Number(item.quantity || 0)
      );
    }
    await product.save();
  }

  await releaseOrderReservations(updatedOrder._id, 'consumed');

  await Payment.findOneAndUpdate(
    { order: updatedOrder._id, razorpayOrderId },
    {
      $set: {
        razorpayPaymentId,
        razorpaySignature: razorpaySignature || undefined,
        paymentStatus: 'captured',
        verifiedAt: new Date(),
      },
    }
  );

  return updatedOrder;
};

/**
 * Creates (or reuses) a Razorpay Order for a prepared LAAVIYA order.
 */
export const createRazorpayOrderForCheckout = async ({
  orderId,
  user = null,
  email = '',
}) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  verifyOrderAccess(order, user, email);

  if (order.paymentStatus === 'paid') {
    throw new ApiError(400, 'This order has already been paid');
  }
  if (order.orderStatus === 'cancelled') {
    throw new ApiError(400, 'Cancelled orders cannot be paid');
  }
  if (
    order.reservationStatus === 'expired' ||
    (order.reservationExpiresAt &&
      new Date(order.reservationExpiresAt) <= new Date())
  ) {
    throw new ApiError(
      400,
      'Your checkout session has expired. Please return to your cart to continue shopping.'
    );
  }

  const amountInPaise = Math.round(Number(order.totalAmount) * 100);
  if (!Number.isFinite(amountInPaise) || amountInPaise <= 0) {
    throw new ApiError(400, 'Invalid payable order amount');
  }

  const existingPayment = await Payment.findOne({
    order: order._id,
    paymentStatus: 'created',
    amount: order.totalAmount,
  });

  if (existingPayment) {
    return {
      razorpayOrderId: existingPayment.razorpayOrderId,
      amountInPaise,
      currency: existingPayment.currency,
      keyId: env.razorpay.keyId,
      orderNumber: order.orderNumber,
      customer: order.customerSnapshot,
    };
  }

  const razorpay = getRazorpayClient();
  const rzpOrder = await razorpay.orders.create({
    amount: amountInPaise,
    currency: 'INR',
    receipt: order.orderNumber,
    notes: {
      orderId: order._id.toString(),
      orderNumber: order.orderNumber,
    },
  });

  const internalPaymentRef = `PAY-${order.orderNumber}-${Date.now()
    .toString()
    .slice(-4)}`;

  await Payment.create({
    internalPaymentRef,
    order: order._id,
    user: user?._id || order.customer || undefined,
    gateway: 'razorpay',
    razorpayOrderId: rzpOrder.id,
    amount: order.totalAmount,
    currency: 'INR',
    paymentStatus: 'created',
  });

  return {
    razorpayOrderId: rzpOrder.id,
    amountInPaise: rzpOrder.amount,
    currency: rzpOrder.currency,
    keyId: env.razorpay.keyId,
    orderNumber: order.orderNumber,
    customer: order.customerSnapshot,
  };
};

/**
 * Verifies Razorpay signature + fetches payment from Razorpay before confirming order.
 */
export const verifyAndCaptureRazorpayPayment = async ({
  orderId,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  user = null,
  email = '',
}) => {
  if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    throw new ApiError(400, 'Missing Razorpay payment verification parameters');
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  verifyOrderAccess(order, user, email);

  if (order.paymentStatus === 'paid') {
    return { order, alreadyVerified: true };
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  if (!timingSafeCompare(expectedSignature, razorpaySignature)) {
    throw new ApiError(400, 'Invalid Razorpay payment signature');
  }

  const razorpay = getRazorpayClient();
  const rzpPayment = await razorpay.payments.fetch(razorpayPaymentId);

  const expectedAmountInPaise = Math.round(Number(order.totalAmount) * 100);
  if (
    rzpPayment.order_id !== razorpayOrderId ||
    rzpPayment.currency !== 'INR' ||
    Number(rzpPayment.amount) !== expectedAmountInPaise
  ) {
    throw new ApiError(
      400,
      'Payment details do not match the expected order amount or currency'
    );
  }

  if (rzpPayment.status === 'authorized') {
    await razorpay.payments.capture(
      razorpayPaymentId,
      expectedAmountInPaise,
      'INR'
    );
  } else if (rzpPayment.status !== 'captured') {
    throw new ApiError(
      400,
      `Payment is not captured (status: ${rzpPayment.status})`
    );
  }

  const confirmedOrder = await finalizePaidOrder({
    orderId: order._id,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  });

  return { order: confirmedOrder, alreadyVerified: false };
};

/**
 * Records a failed payment attempt without cancelling the order reservation prematurely.
 */
export const recordRazorpayFailure = async ({
  orderId,
  razorpayOrderId,
  reason = 'Payment failed',
  user = null,
  email = '',
}) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  verifyOrderAccess(order, user, email);

  if (order.paymentStatus === 'paid') {
    return order;
  }

  if (razorpayOrderId) {
    await Payment.findOneAndUpdate(
      { order: order._id, razorpayOrderId },
      {
        $set: {
          paymentStatus: 'failed',
          failureReason: String(reason).slice(0, 300),
        },
      }
    );
  }

  order.paymentStatus = 'failed';
  await order.save();
  return order;
};

/**
 * Verifies Razorpay webhook signature and processes payment.captured / payment.failed.
 */
export const handleRazorpayWebhook = async ({ rawBody, signature }) => {
  if (!env.razorpay.webhookSecret) {
    throw new ApiError(500, 'Razorpay webhook secret is not configured');
  }
  if (!rawBody || !signature) {
    throw new ApiError(400, 'Missing webhook payload or signature');
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.razorpay.webhookSecret)
    .update(rawBody)
    .digest('hex');

  if (!timingSafeCompare(expectedSignature, signature)) {
    throw new ApiError(400, 'Invalid Razorpay webhook signature');
  }

  const event = JSON.parse(rawBody.toString('utf8'));
  const paymentEntity = event?.payload?.payment?.entity;
  if (!paymentEntity?.order_id) {
    return { handled: false, event: event?.event || 'unknown' };
  }

  const paymentDoc = await Payment.findOne({
    razorpayOrderId: paymentEntity.order_id,
  });

  if (!paymentDoc) {
    return { handled: false, event: event.event };
  }

  if (event.event === 'payment.captured') {
    await finalizePaidOrder({
      orderId: paymentDoc.order,
      razorpayOrderId: paymentEntity.order_id,
      razorpayPaymentId: paymentEntity.id,
      razorpaySignature: signature,
    });
    return { handled: true, event: 'payment.captured' };
  }

  if (event.event === 'payment.failed') {
    await Payment.findOneAndUpdate(
      { _id: paymentDoc._id, paymentStatus: { $ne: 'captured' } },
      {
        $set: {
          paymentStatus: 'failed',
          failureReason: paymentEntity.error_description || 'Payment failed',
        },
      }
    );
    await Order.findOneAndUpdate(
      { _id: paymentDoc.order, paymentStatus: { $ne: 'paid' } },
      { $set: { paymentStatus: 'failed' } }
    );
    return { handled: true, event: 'payment.failed' };
  }

  return { handled: false, event: event.event };
};
