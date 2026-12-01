import mongoose from 'mongoose'

const notificationPreferenceSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    inApp: { type: Boolean, default: true },
    email: { type: Boolean, default: true },
    sms: { type: Boolean, default: false },
    whatsapp: { type: Boolean, default: false },
    newLeadAlert: { type: Boolean, default: true },
    leadAssignmentAlert: { type: Boolean, default: true },
    followUpReminder: { type: Boolean, default: true },
    siteVisitReminder: { type: Boolean, default: true },
    paymentReminder: { type: Boolean, default: true },
  },
  { timestamps: true },
)

const NotificationPreference = mongoose.model('NotificationPreference', notificationPreferenceSchema)

export default NotificationPreference
