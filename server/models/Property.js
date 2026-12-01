import mongoose from 'mongoose'

const priceHistorySchema = new mongoose.Schema(
  {
    price: { type: Number, required: true },
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    note: { type: String, trim: true, default: '' },
  },
  { _id: false },
)

const propertyDocumentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Ownership', 'Registry', 'RERA', 'NOC', 'Tax Receipt', 'Other'],
      default: 'Ownership',
    },
    fileUrl: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { timestamps: false },
)

const propertySchema = new mongoose.Schema(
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
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PropertyOwner',
      default: null,
    },
    assignedAgentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    propertyCode: {
      type: String,
      trim: true,
      uppercase: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Property title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      enum: ['Residential', 'Commercial', 'Industrial'],
      default: 'Residential',
    },
    propertyType: {
      type: String,
      enum: ['Flat / Apartment', 'Villa / House', 'Plot / Land', 'Shop / Office', 'Warehouse', 'Apartment', 'Villa', 'Plot', 'Commercial', 'Office'],
      default: 'Flat / Apartment',
    },
    transactionType: {
      type: String,
      enum: ['Buy', 'Sell', 'Rent'],
      default: 'Sell',
    },
    status: {
      type: String,
      enum: ['Available', 'Reserved', 'Sold', 'Rented', 'Archived'],
      default: 'Available',
    },
    bhk: {
      type: Number,
      min: 0,
      default: 0,
    },
    bedrooms: {
      type: Number,
      min: 0,
      default: 0,
    },
    bathrooms: {
      type: Number,
      min: 0,
      default: 0,
    },
    balconies: {
      type: Number,
      min: 0,
      default: 0,
    },
    carpetArea: {
      type: Number,
      min: 0,
      default: 0,
    },
    builtUpArea: {
      type: Number,
      min: 0,
      default: 0,
    },
    superBuiltUpArea: {
      type: Number,
      min: 0,
      default: 0,
    },
    areaSqFt: {
      type: Number,
      min: 0,
      default: 0,
    },
    floorNumber: {
      type: String,
      trim: true,
      default: '',
    },
    totalFloors: {
      type: String,
      trim: true,
      default: '',
    },
    facing: {
      type: String,
      enum: ['', 'North', 'South', 'East', 'West', 'North-East', 'North-West', 'South-East', 'South-West'],
      default: '',
    },
    furnishingStatus: {
      type: String,
      enum: ['Unfurnished', 'Semi-Furnished', 'Fully Furnished'],
      default: 'Semi-Furnished',
    },
    amenities: {
      type: [String],
      default: [],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    negotiable: {
      type: Boolean,
      default: true,
    },
    maintenanceCharges: {
      type: Number,
      min: 0,
      default: 0,
    },
    priceHistory: {
      type: [priceHistorySchema],
      default: [],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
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
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    googleMapsUrl: {
      type: String,
      trim: true,
      default: '',
    },
    images: {
      type: [String],
      default: [],
    },
    floorPlanUrl: {
      type: String,
      trim: true,
      default: '',
    },
    videoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    tour360Url: {
      type: String,
      trim: true,
      default: '',
    },
    documents: {
      type: [propertyDocumentSchema],
      default: [],
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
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
  },
  { timestamps: true },
)

const Property = mongoose.model('Property', propertySchema)

export default Property
