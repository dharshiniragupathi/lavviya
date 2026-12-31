import crypto from 'node:crypto';
import env from '../config/env.js';
import { getRazorpayClient } from '../config/razorpay.js';
import InventoryLog from '../models/InventoryLog.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import {
  releaseExpiredReservations,
  releaseOrderReservations,
} from './reservationService.js';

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
  const bufA = Buffer.from(String(a || '').trim().toLowerCase(), 'utf8');
  const bufB = Buffer.from(String(b || '').trim().toLowerCase(), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const finalizePaidOrder = async ({
  orderId,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  expectedAmountInPaise = null,
  currency = 'INR',
}) => {
  const existingOrder = await Order.findById(orderId);
  if (!existingOrder) {
    throw new ApiError(404, 'Order not found for payment finalization');
  }

  if (currency && String(currency).toUpperCase() !== 'INR') {
    throw new ApiError(400, 'Unsupported payment currency');
  }

  const orderAmountInPaise = Math.round(Number(existingOrder.totalAmount || 0) * 100);
  if (
    expectedAmountInPaise !== null &&
    Number(expectedAmountInPaise) !== orderAmountInPaise
  ) {
    throw new ApiError(400, 'Payment amount does not match the order total');
  }

  // Atomic transition prevents duplicate stock deduction on concurrent verify + webhook
  const updatedOrder = await Order.findOneAndUpdate(
    { _id: orderId, paymentStatus: { $ne: 'paid' } },
    {
      $set: {
        paymentStatus: 'paid',
        orderStatus: 'confirmed',
        reservationStatus: 'committed',
      },
    },
    { new: true }
  );

  if (!updatedOrder) {
    const alreadyPaid = await Order.findById(orderId);
    return alreadyPaid;
  }

  const stockIssues = [];
  for (const item of updatedOrder.items || []) {
    const sku = String(item.variantSku || '').toUpperCase();
    const qty = Number(item.quantity || 0);
    if (qty <= 0) continue;

    const product = await Product.findOneAndUpdate(
      {
        _id: item.product,
        variants: {
          $elemMatch: { sku, stockQuantity: { $gte: qty } },
        },
      },
      { $inc: { 'variants.$.stockQuantity': -qty } },
      { new: true }
    );

    if (product) {
      const variant = (product.variants || []).find(
        (v) => String(v.sku).toUpperCase() === sku
      );
      const newQty = Number(variant?.stockQuantity ?? 0);
      await InventoryLog.create({
        product: product._id,
        productName: product.name,
        productSku: product.sku || '',
        variantSku: sku,
        size: item.variantDetails?.size || '',
        colourName: item.variantDetails?.colourName || '',
        previousQuantity: newQty + qty,
        newQuantity: newQty,
        delta: -qty,
        reason: `Order confirmed (${updatedOrder.orderNumber})`,
        updatedBy: updatedOrder.customer || null,
        updatedByName: 'Razorpay Payment',
      }).catch(() => null);
    } else {
      stockIssues.push(`${item.productName} (${sku}) qty ${qty}`);
    }
  }

  if (stockIssues.length > 0) {
    const note = `Payment captured; manual stock review needed for: ${stockIssues.join(', ')}`;
    await Order.updateOne(
      { _id: updatedOrder._id },
      { $set: { notes: note.slice(0, 500) } }
    ).catch(() => null);
    updatedOrder.notes = note.slice(0, 500);
  }

  await releaseOrderReservations(updatedOrder._id, 'committed');

  await Payment.findOneAndUpdate(
    { order: updatedOrder._id, razorpayOrderId },
    {
      $set: {
        razorpayPaymentId,
        razorpaySignature: razorpaySignature || undefined,
        paymentStatus: 'captured',
        verifiedAt: new Date(),
        failureReason: null,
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
  await releaseExpiredReservations();

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  verifyOrderAccess(order, user, email);

  if (order.paymentStatus === 'paid') {
    throw new ApiError(409, 'This order has already been paid');
  }

  const pastExpiry =
    order.reservationExpiresAt &&
    new Date(order.reservationExpiresAt) <= new Date();

  if (
    order.reservationStatus === 'expired' ||
    (order.reservationStatus === 'active' && pastExpiry)
  ) {
    if (order.reservationStatus === 'active') {
      await releaseOrderReservations(order._id, 'expired');
      order.reservationStatus = 'expired';
      order.orderStatus = 'cancelled';
      await order.save();
    }
    throw new ApiError(
      409,
      'Your checkout session has expired. Please return to your cart to continue shopping.'
    );
  }

  if (order.orderStatus === 'cancelled' || order.reservationStatus === 'released') {
    throw new ApiError(409, 'Cancelled orders cannot be paid');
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
    expectedAmountInPaise,
    currency: rzpPayment.currency,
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
    console.warn('[LAAVIYA][Webhook] RAZORPAY_WEBHOOK_SECRET is not configured');
    throw new ApiError(503, 'Razorpay webhook secret is not configured');
  }
  if (!rawBody || !signature) {
    console.warn('[LAAVIYA][Webhook] Missing payload or signature header', {
      hasRawBody: Boolean(rawBody),
      hasSignature: Boolean(signature),
    });
    throw new ApiError(400, 'Missing webhook payload or signature');
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.razorpay.webhookSecret)
    .update(rawBody)
    .digest('hex');

  if (!timingSafeCompare(expectedSignature, signature)) {
    console.warn('[LAAVIYA][Webhook] Signature mismatch', {
      rawBodyBytes: Buffer.isBuffer(rawBody) ? rawBody.length : String(rawBody).length,
      signatureLength: String(signature).length,
    });
    throw new ApiError(400, 'Invalid Razorpay webhook signature');
  }

  const event = JSON.parse(rawBody.toString('utf8'));
  console.info('[LAAVIYA][Webhook] Verified event received:', event?.event || 'unknown');
  const paymentEntity = event?.payload?.payment?.entity;
  const orderEntity = event?.payload?.order?.entity;
  const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id;
  if (!razorpayOrderId) {
    return { handled: false, event: event?.event || 'unknown' };
  }

  const paymentDoc = await Payment.findOne({ razorpayOrderId });

  if (!paymentDoc) {
    return { handled: false, event: event.event };
  }

  if (event.event === 'payment.captured' || event.event === 'order.paid') {
    const amountPaise =
      paymentEntity?.amount ?? orderEntity?.amount_paid ?? null;
    const currency = paymentEntity?.currency || orderEntity?.currency || 'INR';

    await finalizePaidOrder({
      orderId: paymentDoc.order,
      razorpayOrderId,
      razorpayPaymentId: paymentEntity?.id || null,
      razorpaySignature: signature,
      expectedAmountInPaise: amountPaise,
      currency,
    });
    return { handled: true, event: event.event };
  }

  if (event.event === 'payment.failed') {
    await Payment.findOneAndUpdate(
      { _id: paymentDoc._id, paymentStatus: { $ne: 'captured' } },
      {
        $set: {
          paymentStatus: 'failed',
          failureReason: String(
            paymentEntity?.error_description || 'Payment failed'
          ).slice(0, 300),
        },
      }
    );
    await Order.findOneAndUpdate(
      {
        _id: paymentDoc.order,
        paymentStatus: { $ne: 'paid' },
        reservationStatus: 'active',
      },
      { $set: { paymentStatus: 'failed' } }
    );
    return { handled: true, event: 'payment.failed' };
  }

  return { handled: false, event: event.event };
};
