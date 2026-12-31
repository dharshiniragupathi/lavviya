import mongoose from 'mongoose';
import Coupon from '../models/Coupon.js';
import Order from '../models/Order.js';
import StockReservation from '../models/StockReservation.js';

export const RESERVATION_TTL_MS = 15 * 60 * 1000;

/**
 * Releases expired checkout stock reservations and marks their unpaid orders as expired.
 */
export const releaseExpiredReservations = async () => {
  const now = new Date();
  const expired = await StockReservation.find({
    status: 'active',
    expiresAt: { $lte: now },
  })
    .select('_id order')
    .lean();

  if (expired.length === 0) {
    return 0;
  }

  const reservationIds = expired.map((r) => r._id);
  const orderIds = Array.from(new Set(expired.map((r) => String(r.order))));

  await StockReservation.updateMany(
    { _id: { $in: reservationIds }, status: 'active' },
    { $set: { status: 'expired' } }
  );

  const ordersToExpire = await Order.find({
    _id: { $in: orderIds },
    paymentStatus: { $in: ['pending', 'failed'] },
    reservationStatus: 'active',
  })
    .select('_id discount.code')
    .lean();

  if (ordersToExpire.length > 0) {
    await Order.updateMany(
      {
        _id: { $in: ordersToExpire.map((o) => o._id) },
        paymentStatus: { $in: ['pending', 'failed'] },
        reservationStatus: 'active',
      },
      {
        $set: {
          reservationStatus: 'expired',
          orderStatus: 'cancelled',
        },
      }
    );

    const couponCounts = new Map();
    for (const o of ordersToExpire) {
      if (o.discount?.code) {
        couponCounts.set(o.discount.code, (couponCounts.get(o.discount.code) || 0) + 1);
      }
    }
    for (const [code, count] of couponCounts.entries()) {
      await Coupon.updateOne(
        { code, usedCount: { $gte: count } },
        { $inc: { usedCount: -count } }
      ).catch(() => null);
    }
  }

  return expired.length;
};

/**
 * Returns a map of `${productId}:${variantSku}` -> total actively reserved units.
 */
export const getActiveReservedQuantities = async (productIds = []) => {
  await releaseExpiredReservations();

  const match = {
    status: 'active',
    expiresAt: { $gt: new Date() },
  };
  if (Array.isArray(productIds) && productIds.length > 0) {
    const objectIds = productIds
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(String(id)));
    match.product = { $in: objectIds };
  }

  const agg = await StockReservation.aggregate([
    { $match: match },
    {
      $group: {
        _id: { product: '$product', variantSku: '$variantSku' },
        reservedQuantity: { $sum: '$quantity' },
      },
    },
  ]);

  const map = new Map();
  for (const row of agg) {
    const key = `${String(row._id.product)}:${String(row._id.variantSku).toUpperCase()}`;
    map.set(key, Number(row.reservedQuantity || 0));
  }
  return map;
};

/**
 * Releases active reservations for a specific abandoned/cancelled pending order.
 */
export const releaseOrderReservations = async (orderId, nextStatus = 'released') => {
  await StockReservation.updateMany(
    { order: orderId, status: 'active' },
    { $set: { status: nextStatus } }
  );
};

