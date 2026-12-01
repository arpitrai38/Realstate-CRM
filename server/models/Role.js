import mongoose from 'mongoose'

const modulePermissionSchema = new mongoose.Schema(
  {
    view: { type: Boolean, default: false },
    create: { type: Boolean, default: false },
    edit: { type: Boolean, default: false },
    delete: { type: Boolean, default: false },
    approve: { type: Boolean, default: false },
    export: { type: Boolean, default: false },
  },
  { _id: false },
)

const roleSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Role name is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    baseRole: {
      type: String,
      required: true,
    },
    financialAccess: {
      type: Boolean,
      default: false,
    },
    branchLevelOnly: {
      type: Boolean,
      default: true,
    },
    modules: {
      type: Map,
      of: modulePermissionSchema,
      default: {},
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
)

roleSchema.index({ companyId: 1, name: 1 }, { unique: true })

const Role = mongoose.model('Role', roleSchema)

export default Role
