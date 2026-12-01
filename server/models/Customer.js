import mongoose from 'mongoose'

const customerDocumentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['KYC', 'PAN', 'Aadhaar', 'Address Proof', 'Income Proof', 'Other'],
      default: 'KYC',
    },
    fileUrl: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { timestamps: false },
)

const customerCommunicationSchema = new mongoose.Schema(
  {
    channel: {
      type: String,
      enum: ['Call', 'Email', 'WhatsApp', 'Meeting', 'Note'],
      default: 'Note',
    },
    summary: { type: String, required: true, trim: true },
    loggedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    loggedAt: { type: Date, default: Date.now },
  },
  { timestamps: false },
)

const customerSchema = new mongoose.Schema(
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
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      default: null,
    },
    assignedAgentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    customerCode: {
      type: String,
      trim: true,
      uppercase: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    phone: {
      type: String,
      required: [true, 'Customer phone is required'],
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
    budget: {
      type: Number,
      min: 0,
      default: 0,
    },
    preferredPropertyType: {
      type: String,
      trim: true,
      default: '',
    },
    preferredLocation: {
      type: String,
      trim: true,
      default: '',
    },
    kyc: {
      panNumber: { type: String, trim: true, uppercase: true, default: '' },
      aadhaarLast4: { type: String, trim: true, default: '' },
      kycStatus: {
        type: String,
        enum: ['pending', 'verified', 'rejected'],
        default: 'pending',
      },
    },
    documents: {
      type: [customerDocumentSchema],
      default: [],
    },
    communicationHistory: {
      type: [customerCommunicationSchema],
      default: [],
    },
    favouriteProperties: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Property' }],
      default: [],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
)

const Customer = mongoose.model('Customer', customerSchema)

export default Customer
