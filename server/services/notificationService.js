import { ROLES } from '../config/roles.js'
import Notification from '../models/Notification.js'
import NotificationPreference from '../models/NotificationPreference.js'
import User from '../models/User.js'

let ioInstance = null

export function setSocketIO(io) {
  ioInstance = io
}

export async function sendNotifications({
  companyId = null,
  branchId = null,
  recipientIds = [],
  type = 'system',
  title,
  message,
  metadata = {},
}) {
  const uniqueIds = [...new Set(recipientIds.filter(Boolean).map((id) => id.toString()))]
  if (uniqueIds.length === 0) return []

  const prefs = await NotificationPreference.find({ userId: { $in: uniqueIds } }).lean()
  const prefMap = new Map(prefs.map((p) => [p.userId.toString(), p]))

  const createdNotifications = []
  for (const recipientId of uniqueIds) {
    const pref = prefMap.get(recipientId)
    if (pref && pref.inApp === false) continue
    if (pref && type === 'new_lead' && pref.newLeadAlert === false) continue
    if (pref && type === 'lead_assigned' && pref.leadAssignmentAlert === false) continue

    const notif = await Notification.create({
      companyId,
      branchId,
      recipientId,
      type,
      title,
      message,
      channel: 'in_app',
      metadata,
    })

    createdNotifications.push(notif)
    if (ioInstance) {
      ioInstance.to(`user:${recipientId}`).emit('notification:new', notif)
    }
  }

  return createdNotifications
}

/**
 * Notifies ONLY the selected branch's manager and branch sales team.
 * Other branches in the company receive zero notifications.
 */
export async function notifySelectedBranchForLead({
  companyId,
  branch,
  lead,
  assignedExecutive,
  distanceKm,
  reason,
}) {
  const branchSalesTeam = await User.find({
    companyId,
    branchId: branch._id,
    isActive: true,
    role: { $in: [ROLES.BRANCH_MANAGER, ROLES.SALES_MANAGER, ROLES.SALES_EXECUTIVE] },
  }).select('_id')

  const recipientIds = branchSalesTeam.map((u) => u._id.toString())
  if (branch.managerId) {
    recipientIds.push(branch.managerId.toString())
  }

  const distLabel = distanceKm != null ? `${distanceKm} km away` : 'PIN/City match'
  const branchNotifications = await sendNotifications({
    companyId,
    branchId: branch._id,
    recipientIds,
    type: 'new_lead',
    title: `New Lead Routed to ${branch.name}`,
    message: `${lead.name} (${lead.phone}) assigned to ${branch.name} (${distLabel}). ${reason}`,
    metadata: {
      leadId: lead._id,
      leadCode: lead.leadCode,
      branchId: branch._id,
      distanceKm,
    },
  })

  if (assignedExecutive) {
    await sendNotifications({
      companyId,
      branchId: branch._id,
      recipientIds: [assignedExecutive._id],
      type: 'lead_assigned',
      title: `Lead Assigned: ${lead.name}`,
      message: `You have been assigned lead ${lead.leadCode || lead.name} (${lead.preferredLocation || lead.preferredCity || 'New Inquiry'}).`,
      metadata: {
        leadId: lead._id,
        leadCode: lead.leadCode,
        branchId: branch._id,
      },
    })
  }

  return branchNotifications
}
