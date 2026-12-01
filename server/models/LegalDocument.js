import mongoose from 'mongoose'

const documentVersionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    fileUrl: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    uploadedAt: { type: Date, default: Date.now },
    note: { type: String, trim: true, default: '' },
  },
  { _id: false },
)

const legalDocumentSchema = new mongoose.Schema(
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
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Document title is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: ['Property Ownership', 'Registry', 'Agreement', 'Customer KYC', 'Employee Document', 'Other'],
      default: 'Agreement',
    },
    linkedEntityType: {
      type: String,
      enum: ['Property', 'Customer', 'Employee', 'Company'],
      default: 'Company',
    },
    linkedEntityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    fileUrl: {
      type: String,
      required: true,
    },
    version: {
      type: Number,
      default: 1,
    },
    versions: {
      type: [documentVersionSchema],
      default: [],
    },
    expiryDate: {
      type: Date,
      default: null,
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    verificationNote: {
      type: String,
      trim: true,
      default: '',
    },
    signatureStatus: {
      type: String,
      enum: ['none', 'requested', 'signed'],
      default: 'none',
    },
    signedByName: {
      type: String,
      trim: true,
      default: '',
    },
    signedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
)

const LegalDocument = mongoose.model('LegalDocument', legalDocumentSchema)

export default LegalDocument
