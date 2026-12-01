import mongoose from 'mongoose'

const ownerDocumentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['KYC', 'PAN', 'Aadhaar', 'Ownership', 'Agreement', 'Other'],
      default: 'KYC',
    },
    fileUrl: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { timestamps: false },
)

const communicationEntrySchema = new mongoose.Schema(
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

const propertyOwnerSchema = new mongoose.Schema(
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
    name: {
      type: String,
      required: [true, 'Owner name is required'],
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
      required: [true, 'Owner phone is required'],
      trim: true,
    },
    alternatePhone: {
      type: String,
      trim: true,
      default: '',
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
    ownershipType: {
      type: String,
      enum: ['Individual', 'Joint', 'Builder', 'Company'],
      default: 'Individual',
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
    paymentDetails: {
      bankName: { type: String, trim: true, default: '' },
      accountHolder: { type: String, trim: true, default: '' },
      accountNumberLast4: { type: String, trim: true, default: '' },
      ifscCode: { type: String, trim: true, uppercase: true, default: '' },
      upiId: { type: String, trim: true, default: '' },
    },
    documents: {
      type: [ownerDocumentSchema],
      default: [],
    },
    communicationHistory: {
      type: [communicationEntrySchema],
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

const PropertyOwner = mongoose.model('PropertyOwner', propertyOwnerSchema)

export default PropertyOwner
