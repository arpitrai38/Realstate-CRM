import mongoose from 'mongoose'

const subscriptionTransactionSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    planCode: {
      type: String,
      required: true,
      lowercase: true,
    },
    billingCycle: {
      type: String,
      enum: ['trial', 'monthly', 'yearly'],
      default: 'monthly',
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    finalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    couponCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    paymentGateway: {
      type: String,
      enum: ['TestCheckout', 'Razorpay', 'Stripe', 'Manual'],
      default: 'TestCheckout',
    },
    transactionRef: {
      type: String,
      trim: true,
      default: '',
    },
    invoiceNumber: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['Paid', 'Pending', 'Failed', 'Refunded'],
      default: 'Paid',
    },
    startsAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true },
)

const SubscriptionTransaction = mongoose.model(
  'SubscriptionTransaction',
  subscriptionTransactionSchema,
)

export default SubscriptionTransaction
