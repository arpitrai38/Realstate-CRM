import mongoose from 'mongoose'

const platformSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    platformName: {
      type: String,
      default: 'EstateFlow CRM',
    },
    supportEmail: {
      type: String,
      default: 'support@estateflow.local',
    },
    defaultTrialDays: {
      type: Number,
      default: 14,
    },
    defaultCurrency: {
      type: String,
      default: 'INR',
    },
    allowPublicCompanySignup: {
      type: Boolean,
      default: true,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
)

const PlatformSetting = mongoose.model('PlatformSetting', platformSettingSchema)

export default PlatformSetting
