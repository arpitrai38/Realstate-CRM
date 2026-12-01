import mongoose from 'mongoose'

const negotiationEntrySchema = new mongoose.Schema(
  {
    offeredPrice: { type: Number, required: true },
    note: { type: String, trim: true, default: '' },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
)

const bookingSchema = new mongoose.Schema(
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
    bookingCode: {
      type: String,
      trim: true,
      uppercase: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer is required'],
    },
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      default: null,
    },
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Property is required'],
    },
    salesExecutiveId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Sales executive is required'],
      index: true,
    },
    listedPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    negotiatedPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    tokenAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    finalPayableAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['Pending Approval', 'Confirmed', 'Closed', 'Cancelled'],
      default: 'Pending Approval',
    },
    negotiationHistory: {
      type: [negotiationEntrySchema],
      default: [],
    },
    approval: {
      approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      approvedAt: { type: Date, default: null },
      note: { type: String, trim: true, default: '' },
    },
    cancellation: {
      cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      cancelledAt: { type: Date, default: null },
      reason: { type: String, trim: true, default: '' },
      refundAmount: { type: Number, default: 0, min: 0 },
      refundStatus: {
        type: String,
        enum: ['none', 'pending', 'processed'],
        default: 'none',
      },
    },
    receiptNumber: {
      type: String,
      trim: true,
      default: '',
    },
    agreementNumber: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true },
)

const Booking = mongoose.model('Booking', bookingSchema)

export default Booking
