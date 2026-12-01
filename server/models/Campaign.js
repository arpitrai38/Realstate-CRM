import mongoose from 'mongoose'

const campaignSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Campaign name is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    channel: {
      type: String,
      enum: ['Email', 'SMS', 'WhatsApp', 'Social Media', 'Property Promotion', 'Referral', 'Landing Page'],
      default: 'Social Media',
    },
    budget: {
      type: Number,
      default: 0,
      min: 0,
    },
    spent: {
      type: Number,
      default: 0,
      min: 0,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['Draft', 'Active', 'Paused', 'Completed'],
      default: 'Active',
    },
    promotedPropertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      default: null,
    },
    referralCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    referralRewardAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    leadsGenerated: {
      type: Number,
      default: 0,
      min: 0,
    },
    conversions: {
      type: Number,
      default: 0,
      min: 0,
    },
    revenueAttributed: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true },
)

const Campaign = mongoose.model('Campaign', campaignSchema)

export default Campaign
