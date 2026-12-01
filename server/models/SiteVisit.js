import mongoose from 'mongoose'

const rescheduleEntrySchema = new mongoose.Schema(
  {
    previousDate: { type: Date, required: true },
    newDate: { type: Date, required: true },
    reason: { type: String, trim: true, default: '' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
)

const siteVisitSchema = new mongoose.Schema(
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
    visitCode: {
      type: String,
      trim: true,
      uppercase: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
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
    scheduledAt: {
      type: Date,
      required: [true, 'Visit date and time are required'],
    },
    status: {
      type: String,
      enum: ['Scheduled', 'Confirmed', 'Rescheduled', 'Checked In', 'Completed', 'Cancelled'],
      default: 'Scheduled',
    },
    checkInAt: {
      type: Date,
      default: null,
    },
    checkOutAt: {
      type: Date,
      default: null,
    },
    checkInLocation: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
    },
    customerFeedback: {
      type: String,
      trim: true,
      default: '',
    },
    interestRating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    visitNotes: {
      type: String,
      trim: true,
      default: '',
    },
    nextFollowUpDate: {
      type: Date,
      default: null,
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: '',
    },
    rescheduleHistory: {
      type: [rescheduleEntrySchema],
      default: [],
    },
  },
  { timestamps: true },
)

const SiteVisit = mongoose.model('SiteVisit', siteVisitSchema)

export default SiteVisit
