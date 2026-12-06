import mongoose from 'mongoose'

const companyDocumentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Registration', 'GST', 'PAN', 'RERA', 'Agreement', 'Other'],
      default: 'Other',
    },
    fileUrl: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    uploadedAt: { type: Date, default: Date.now },
  },
  { timestamps: false },
)

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Company email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Company phone is required'],
      trim: true,
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      trim: true,
      default: '',
    },
    state: {
      type: String,
      trim: true,
      default: '',
    },
    pinCode: {
      type: String,
      trim: true,
      default: '',
    },
    gstNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    logoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    documents: {
      type: [companyDocumentSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending',
    },
    statusReason: {
      type: String,
      trim: true,
      default: '',
    },
    subscriptionPlan: {
      type: String,
      enum: ['free_trial', 'basic', 'professional', 'enterprise'],
      default: 'free_trial',
    },
    subscriptionStatus: {
      type: String,
      enum: ['trial', 'active', 'expired', 'cancelled'],
      default: 'trial',
    },
    subscriptionExpiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
    usageLimits: {
      maxBranches: { type: Number, default: 3 },
      maxEmployees: { type: Number, default: 15 },
      maxProperties: { type: Number, default: 100 },
      maxLeads: { type: Number, default: 500 },
    },
    settings: {
      currency: { type: String, default: 'INR' },
      gstRate: { type: Number, default: 18 },
      brandPrimaryColor: { type: String, default: '#1e3a8a' },
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    verification: {
      isVerified: { type: Boolean, default: false },
      method: {
        type: String,
        enum: ['self_document', 'super_admin', 'pending'],
        default: 'pending',
      },
      documentType: { type: String, trim: true, default: '' },
      documentNumber: { type: String, trim: true, uppercase: true, default: '' },
      verifiedAt: { type: Date, default: null },
    },
  },
  { timestamps: true },
)

const Company = mongoose.model('Company', companySchema)

export default Company
