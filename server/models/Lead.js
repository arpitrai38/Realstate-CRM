import mongoose from 'mongoose'

export const LEAD_STAGES = [
  'New Inquiry',
  'Contacted',
  'Qualified',
  'Site Visit',
  'Negotiation',
  'Booking',
  'Closed Won',
  'Closed Lost',
]

const activityEntrySchema = new mongoose.Schema(
  {
    action: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
)

const followUpEntrySchema = new mongoose.Schema(
  {
    channel: {
      type: String,
      enum: ['Phone Call', 'Meeting', 'WhatsApp', 'Email', 'Site Visit', 'Note'],
      default: 'Phone Call',
    },
    note: { type: String, required: true, trim: true },
    outcome: { type: String, trim: true, default: '' },
    loggedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    loggedAt: { type: Date, default: Date.now },
  },
  { _id: false },
)

const leadSchema = new mongoose.Schema(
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
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    leadCode: {
      type: String,
      trim: true,
      uppercase: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Lead name is required'],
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
      required: [true, 'Phone number is required'],
      trim: true,
    },
    alternatePhone: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: LEAD_STAGES,
      default: 'New Inquiry',
    },
    priority: {
      type: String,
      enum: ['Hot', 'Warm', 'Cold'],
      default: 'Warm',
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: 50,
    },
    source: {
      type: String,
      enum: [
        'Website',
        'Customer Portal',
        'CSV Import',
        'Referral',
        'Advertisement',
        'Social Media',
        'Walk-in',
        'Portal',
        'Other',
      ],
      default: 'Website',
    },
    budget: {
      type: Number,
      min: 0,
      default: 0,
    },
    preferredLocation: {
      type: String,
      trim: true,
      default: '',
    },
    preferredCity: {
      type: String,
      trim: true,
      default: '',
    },
    preferredPinCode: {
      type: String,
      trim: true,
      default: '',
    },
    customerCoordinates: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
      permissionGranted: { type: Boolean, default: false },
    },
    propertyRequirements: {
      type: String,
      trim: true,
      default: '',
    },
    interestedProperty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      default: null,
    },
    convertedCustomerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    lostReason: {
      type: String,
      trim: true,
      default: '',
    },
    routingReason: {
      type: String,
      trim: true,
      default: '',
    },
    routingDistanceKm: {
      type: Number,
      default: null,
    },
    routedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    activityTimeline: {
      type: [activityEntrySchema],
      default: [],
    },
    followUpHistory: {
      type: [followUpEntrySchema],
      default: [],
    },
  },
  { timestamps: true },
)

const Lead = mongoose.model('Lead', leadSchema)

export default Lead
