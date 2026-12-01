import mongoose from 'mongoose'

const candidateEvaluationSchema = new mongoose.Schema(
  {
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },
    branchName: { type: String, default: '' },
    distanceKm: { type: Number, default: null },
    eligible: { type: Boolean, default: false },
    skipReason: { type: String, default: '' },
  },
  { _id: false },
)

const leadRoutingLogSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      required: true,
      index: true,
    },
    fromBranchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      default: null,
    },
    toBranchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      default: null,
    },
    assignedExecutiveId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    actionType: {
      type: String,
      enum: ['auto_route', 'fallback_route', 'manual_transfer', 'auto_reassign'],
      required: true,
    },
    locationSource: {
      type: String,
      enum: ['gps', 'geocoded', 'pin_city_fallback', 'manual'],
      default: 'manual',
    },
    customerCoordinates: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
    },
    distanceKm: {
      type: Number,
      default: null,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    candidatesEvaluated: {
      type: [candidateEvaluationSchema],
      default: [],
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true },
)

const LeadRoutingLog = mongoose.model('LeadRoutingLog', leadRoutingLogSchema)

export default LeadRoutingLog
