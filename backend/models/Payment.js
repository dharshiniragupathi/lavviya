import mongoose from 'mongoose';

// Payment stores only gateway references and status; never store card numbers or CVV.
const paymentSchema = new mongoose.Schema(
  {
    internalPaymentRef: {
      type: String,
      required: [true, 'Internal payment reference is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: [true, 'Order reference is required'],
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    gateway: {
      type: String,
      enum: ['razorpay'],
      default: 'razorpay',
    },
    razorpayOrderId: {
      type: String,
      required: [true, 'Razorpay order ID is required'],
      trim: true,
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      default: undefined,
    },
    razorpaySignature: {
      type: String,
      trim: true,
      select: false,
      default: undefined,
    },
    amount: {
      type: Number,
      required: [true, 'Payment amount is required'],
      min: [0, 'Payment amount cannot be negative'],
    },
    currency: {
      type: String,
      uppercase: true,
      trim: true,
      default: 'INR',
    },
    paymentStatus: {
      type: String,
      enum: ['created', 'authorized', 'captured', 'failed', 'refunded'],
      default: 'created',
      index: true,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    refundReference: {
      type: String,
      trim: true,
      default: null,
    },
    refundedAt: {
      type: Date,
      default: null,
    },
    failureReason: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    timestamps: true,
    strict: 'throw',
  }
);

paymentSchema.index({ razorpayPaymentId: 1 }, { unique: true, sparse: true });

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;
