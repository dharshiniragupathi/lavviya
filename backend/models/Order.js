import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    productSlug: {
      type: String,
      trim: true,
      default: '',
    },
    productSku: {
      type: String,
      uppercase: true,
      trim: true,
      default: '',
    },
    variantSku: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    variantDetails: {
      size: { type: String, required: true, trim: true },
      colourName: { type: String, required: true, trim: true },
      colourHex: { type: String, trim: true, default: '#301A0D' },
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
    },
    priceAtPurchase: {
      type: Number,
      required: true,
      min: [0, 'Purchase price cannot be negative'],
    },
    originalPriceAtPurchase: {
      type: Number,
      min: [0, 'Original price cannot be negative'],
      default: 0,
    },
    lineTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    packed: {
      type: Boolean,
      default: false,
    },
    packedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    isGuestOrder: {
      type: Boolean,
      default: false,
    },
    customerSnapshot: {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
      phone: { type: String, trim: true, default: '' },
    },
    deliveryAddressSnapshot: {
      recipientName: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      line1: { type: String, required: true, trim: true },
      line2: { type: String, trim: true, default: '' },
      city: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
      postalCode: { type: String, required: true, trim: true },
      country: { type: String, trim: true, default: 'India' },
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator(items) {
          return Array.isArray(items) && items.length > 0;
        },
        message: 'Order must contain at least one item',
      },
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    shippingAmount: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    discount: {
      code: { type: String, uppercase: true, trim: true, default: null },
      amount: { type: Number, min: 0, default: 0 },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded', 'partially_refunded'],
      default: 'pending',
      index: true,
    },
    orderStatus: {
      type: String,
      enum: [
        'placed',
        'confirmed',
        'packed',
        'shipped',
        'delivered',
        'cancelled',
        'returned',
      ],
      default: 'placed',
      index: true,
    },
    deliveryInstructions: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: undefined,
    },
    reservationExpiresAt: {
      type: Date,
      default: null,
    },
    reservationStatus: {
      type: String,
      enum: ['none', 'active', 'committed', 'released', 'expired'],
      default: 'none',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    dispatchDetails: {
      courierName: { type: String, trim: true, default: '' },
      trackingNumber: { type: String, trim: true, default: '' },
      packedAt: { type: Date, default: null },
      shippedAt: { type: Date, default: null },
      deliveredAt: { type: Date, default: null },
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

const Order = mongoose.model('Order', orderSchema);

export default Order;
