import mongoose from 'mongoose'

const employeeProfileSchema = new mongoose.Schema(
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
      required: true,
      unique: true,
    },
    employeeCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    department: {
      type: String,
      trim: true,
      default: 'Sales',
    },
    designation: {
      type: String,
      trim: true,
      default: 'Executive',
    },
    teamName: {
      type: String,
      trim: true,
      default: '',
    },
    profilePhotoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    monthlyTarget: {
      type: Number,
      default: 0,
      min: 0,
    },
    achievedSales: {
      type: Number,
      default: 0,
      min: 0,
    },
    commissionRate: {
      type: Number,
      default: 2,
      min: 0,
      max: 100,
    },
    joiningDate: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
)

employeeProfileSchema.index({ companyId: 1, employeeCode: 1 }, { unique: true })

const EmployeeProfile = mongoose.model('EmployeeProfile', employeeProfileSchema)

export default EmployeeProfile
