import mongoose from 'mongoose';

const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    variantSku: {
      type: String,
      required: [true, 'Variant SKU is required'],
      uppercase: true,
      trim: true,
    },
    size: {
      type: String,
      required: true,
      trim: true,
    },
    colourName: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
      max: [20, 'Maximum 20 units per item'],
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
    couponCode: {
      type: String,
      uppercase: true,
      trim: true,
      default: null,
    },
    subtotal: {
      type: Number,
      min: 0,
      default: 0,
    },
    discountAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    totalAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

cartSchema.pre('save', function recalculateTotals(next) {
  const subtotal = this.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  this.subtotal = Math.max(0, subtotal);
  this.totalAmount = Math.max(0, this.subtotal - (this.discountAmount || 0));
  next();
});

const Cart = mongoose.model('Cart', cartSchema);

export default Cart;
