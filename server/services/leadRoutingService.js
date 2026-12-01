import { ROLES } from '../config/roles.js'
import Branch from '../models/Branch.js'
import Lead from '../models/Lead.js'
import LeadRoutingLog from '../models/LeadRoutingLog.js'
import User from '../models/User.js'
import { logAudit } from '../utils/auditLogger.js'
import { geocodeAddress, haversineDistanceKm, isBranchOpenAt } from './geoService.js'
import { notifySelectedBranchForLead, sendNotifications } from './notificationService.js'

async function syncBranchCounts(branchIds) {
  const uniqueIds = [...new Set(branchIds.filter(Boolean).map((id) => id.toString()))]
  for (const branchId of uniqueIds) {
    const activeCount = await Lead.countDocuments({
      branchId,
      status: { $nin: ['Closed Won', 'Closed Lost'] },
    })
    await Branch.findByIdAndUpdate(branchId, { currentActiveLeadCount: activeCount })
  }
}

/**
 * Picks the active sales executive / manager in the selected branch with the fewest open leads.
 */
async function pickExecutiveByWorkload(companyId, branch) {
  const candidates = await User.find({
    companyId,
    branchId: branch._id,
    isActive: true,
    role: { $in: [ROLES.SALES_EXECUTIVE, ROLES.SALES_MANAGER] },
  }).select('_id name email role')

  if (candidates.length === 0) {
    if (branch.managerId) {
      return User.findById(branch.managerId).select('_id name email role')
    }
    return null
  }

  const workloadCounts = await Lead.aggregate([
    {
      $match: {
        companyId: branch.companyId,
        branchId: branch._id,
        assignedTo: { $in: candidates.map((c) => c._id) },
        status: { $nin: ['Closed Won', 'Closed Lost'] },
      },
    },
    { $group: { _id: '$assignedTo', openCount: { $sum: 1 } } },
  ])

  const countMap = new Map(workloadCounts.map((w) => [w._id.toString(), w.openCount]))
  candidates.sort((a, b) => {
    const diff = (countMap.get(a._id.toString()) || 0) - (countMap.get(b._id.toString()) || 0)
    if (diff !== 0) return diff
    return a.role === ROLES.SALES_EXECUTIVE ? -1 : 1
  })

  return candidates[0]
}

/**
 * Routes a lead to the nearest eligible branch of the SAME company using real GPS
 * (when permitted) or real geocoded PIN/city/locality coordinates.
 */
export async function routeLeadToNearestBranch({
  companyId,
  lead,
  customerLocation = null,
  actorId = null,
  ignoreWorkingHours = false,
  evaluationTime = new Date(),
}) {
  const branches = await Branch.find({ companyId, isActive: true })
  if (branches.length === 0) {
    throw new Error('No active branches found for this company')
  }

  // 1. Resolve customer coordinates dynamically
  let resolvedLat = null
  let resolvedLng = null
  let locationSource = 'pin_city_fallback'

  const suppliedLat = customerLocation?.latitude ?? lead.customerCoordinates?.latitude
  const suppliedLng = customerLocation?.longitude ?? lead.customerCoordinates?.longitude
  const permitted =
    Boolean(customerLocation?.permissionGranted) || Boolean(lead.customerCoordinates?.permissionGranted)

  if (permitted && typeof suppliedLat === 'number' && typeof suppliedLng === 'number') {
    resolvedLat = suppliedLat
    resolvedLng = suppliedLng
    locationSource = 'gps'
  } else if (lead.preferredPinCode || lead.preferredLocation || lead.preferredCity) {
    const geocoded = await geocodeAddress({
      locality: lead.preferredLocation,
      city: lead.preferredCity,
      pinCode: lead.preferredPinCode,
    })
    if (geocoded) {
      resolvedLat = geocoded.latitude
      resolvedLng = geocoded.longitude
      locationSource = 'geocoded'
    }
  }

  // 2. Evaluate distance, working hours, holidays & lead capacity per branch
  const evaluated = []
  for (const branch of branches) {
    const activeCount = await Lead.countDocuments({
      companyId,
      branchId: branch._id,
      status: { $nin: ['Closed Won', 'Closed Lost'] },
    })
    if (branch.currentActiveLeadCount !== activeCount) {
      branch.currentActiveLeadCount = activeCount
      await branch.save()
    }

    const distanceKm =
      resolvedLat != null &&
      resolvedLng != null &&
      branch.latitude != null &&
      branch.longitude != null
        ? haversineDistanceKm(resolvedLat, resolvedLng, branch.latitude, branch.longitude)
        : null

    const pinMatch =
      Boolean(lead.preferredPinCode) &&
      String(branch.pinCode || '').trim() === String(lead.preferredPinCode).trim()
    const cityMatch =
      Boolean(lead.preferredCity) &&
      String(branch.city || '').toLowerCase().trim() ===
        String(lead.preferredCity).toLowerCase().trim()

    let eligible = true
    const skipReasons = []

    if (activeCount >= branch.maxLeadCapacity) {
      eligible = false
      skipReasons.push(`Capacity full (${activeCount}/${branch.maxLeadCapacity})`)
    }

    if (!ignoreWorkingHours) {
      const hoursStatus = isBranchOpenAt(branch, evaluationTime)
      if (!hoursStatus.open) {
        eligible = false
        skipReasons.push(hoursStatus.reason)
      }
    }

    evaluated.push({
      branch,
      distanceKm,
      pinMatch,
      cityMatch,
      eligible,
      skipReason: skipReasons.join('; '),
    })
  }

  // Sort by real distance (km), then PIN match, then City match, then lowest workload
  evaluated.sort((a, b) => {
    if (a.distanceKm != null && b.distanceKm != null) {
      return a.distanceKm - b.distanceKm
    }
    if (a.distanceKm != null) return -1
    if (b.distanceKm != null) return 1
    if (a.pinMatch !== b.pinMatch) return a.pinMatch ? -1 : 1
    if (a.cityMatch !== b.cityMatch) return a.cityMatch ? -1 : 1
    return a.branch.currentActiveLeadCount - b.branch.currentActiveLeadCount
  })

  const selectedCandidate = evaluated.find((c) => c.eligible)
  if (!selectedCandidate) {
    throw new Error('All active company branches are currently closed or at full lead capacity')
  }

  const absoluteNearest = evaluated[0]
  const usedFallback = absoluteNearest.branch._id.toString() !== selectedCandidate.branch._id.toString()
  const actionType = usedFallback ? 'fallback_route' : 'auto_route'

  const reason = usedFallback
    ? `Fallback to ${selectedCandidate.branch.name} (${selectedCandidate.distanceKm ?? 'N/A'} km); nearest ${absoluteNearest.branch.name} skipped (${absoluteNearest.skipReason}).`
    : selectedCandidate.distanceKm != null
      ? `Nearest eligible branch (${selectedCandidate.distanceKm} km via ${locationSource}).`
      : `Matched branch by ${selectedCandidate.pinMatch ? 'PIN code' : selectedCandidate.cityMatch ? 'city' : 'availability'}.`

  const selectedBranch = selectedCandidate.branch
  const assignedExecutive = await pickExecutiveByWorkload(companyId, selectedBranch)
  const previousBranchId = lead.branchId

  lead.branchId = selectedBranch._id
  if (assignedExecutive) {
    lead.assignedTo = assignedExecutive._id
  }
  if (resolvedLat != null && resolvedLng != null) {
    lead.customerCoordinates = {
      latitude: resolvedLat,
      longitude: resolvedLng,
      permissionGranted: locationSource === 'gps',
    }
  }
  lead.routingReason = reason
  lead.routingDistanceKm = selectedCandidate.distanceKm
  lead.routedAt = new Date()
  lead.activityTimeline.unshift({
    action: usedFallback ? 'FALLBACK_ROUTED' : 'SMART_ROUTED',
    description: `${reason}${assignedExecutive ? ` Assigned to ${assignedExecutive.name}.` : ''}`,
    actorId,
  })
  await lead.save()

  await syncBranchCounts([previousBranchId, selectedBranch._id])

  const routingLog = await LeadRoutingLog.create({
    companyId,
    leadId: lead._id,
    fromBranchId: previousBranchId || null,
    toBranchId: selectedBranch._id,
    assignedExecutiveId: assignedExecutive?._id || null,
    actionType,
    locationSource,
    customerCoordinates: { latitude: resolvedLat, longitude: resolvedLng },
    distanceKm: selectedCandidate.distanceKm,
    reason,
    candidatesEvaluated: evaluated.map((c) => ({
      branchId: c.branch._id,
      branchName: c.branch.name,
      distanceKm: c.distanceKm,
      eligible: c.eligible,
      skipReason: c.skipReason,
    })),
    actorId,
  })

  await logAudit({
    companyId,
    actorId,
    action: actionType.toUpperCase(),
    module: 'leads',
    targetId: lead._id,
    details: { toBranchId: selectedBranch._id, distanceKm: selectedCandidate.distanceKm, reason },
  })

  await notifySelectedBranchForLead({
    companyId,
    branch: selectedBranch,
    lead,
    assignedExecutive,
    distanceKm: selectedCandidate.distanceKm,
    reason,
  })

  return {
    lead,
    selectedBranch,
    assignedExecutive,
    routingLog,
  }
}

export async function transferLeadManually({
  lead,
  toBranchId,
  toExecutiveId = null,
  reason = 'Manual transfer',
  actorId,
}) {
  const toBranch = await Branch.findOne({ _id: toBranchId, companyId: lead.companyId, isActive: true })
  if (!toBranch) {
    throw new Error('Target active branch not found in this company')
  }

  const previousBranchId = lead.branchId
  let executive = null
  if (toExecutiveId) {
    executive = await User.findOne({ _id: toExecutiveId, companyId: lead.companyId, isActive: true })
  } else {
    executive = await pickExecutiveByWorkload(lead.companyId, toBranch)
  }

  lead.branchId = toBranch._id
  if (executive) lead.assignedTo = executive._id
  lead.routingReason = reason
  lead.routedAt = new Date()
  lead.activityTimeline.unshift({
    action: 'MANUAL_TRANSFER',
    description: `Transferred to ${toBranch.name}${executive ? ` (${executive.name})` : ''}: ${reason}`,
    actorId,
  })
  await lead.save()
  await syncBranchCounts([previousBranchId, toBranch._id])

  const routingLog = await LeadRoutingLog.create({
    companyId: lead.companyId,
    leadId: lead._id,
    fromBranchId: previousBranchId || null,
    toBranchId: toBranch._id,
    assignedExecutiveId: executive?._id || null,
    actionType: 'manual_transfer',
    locationSource: 'manual',
    reason,
    actorId,
  })

  await sendNotifications({
    companyId: lead.companyId,
    branchId: toBranch._id,
    recipientIds: [toBranch.managerId, executive?._id],
    type: 'lead_transferred',
    title: `Lead Transferred: ${lead.name}`,
    message: `Lead ${lead.leadCode || lead.name} transferred to ${toBranch.name}. Reason: ${reason}`,
    metadata: { leadId: lead._id, branchId: toBranch._id },
  })

  return { lead, toBranch, executive, routingLog }
}
