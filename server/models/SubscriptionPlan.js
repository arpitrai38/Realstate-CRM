import mongoose from 'mongoose'

const subscriptionPlanSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    monthlyPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    yearlyPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    trialDays: {
      type: Number,
      default: 0,
      min: 0,
    },
    limits: {
      maxBranches: { type: Number, default: 3 },
      maxEmployees: { type: Number, default: 15 },
      maxProperties: { type: Number, default: 100 },
      maxLeads: { type: Number, default: 500 },
    },
    features: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
)

const SubscriptionPlan = mongoose.model('SubscriptionPlan', subscriptionPlanSchema)

export default SubscriptionPlan
