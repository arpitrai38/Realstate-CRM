import Branch from '../models/Branch.js'
import Lead from '../models/Lead.js'
import LeadRoutingLog from '../models/LeadRoutingLog.js'
import { geocodeAddress } from '../services/geoService.js'
import {
  routeLeadToNearestBranch,
  transferLeadManually,
} from '../services/leadRoutingService.js'

export async function routeSingleLead(req, res, next) {
  try {
    const lead = await Lead.findOne({
      _id: req.params.leadId,
      ...(req.tenantFilter || {}),
    })
    if (!lead) {
      res.status(404)
      throw new Error('Lead not found')
    }

    const result = await routeLeadToNearestBranch({
      companyId: lead.companyId,
      lead,
      customerLocation: req.body?.customerLocation || null,
      actorId: req.user._id,
      ignoreWorkingHours: Boolean(req.body?.ignoreWorkingHours),
    })

    res.json(result)
  } catch (err) {
    next(err)
  }
}

export async function transferLead(req, res, next) {
  try {
    const { toBranchId, toExecutiveId, reason } = req.body
    if (!toBranchId) {
      res.status(400)
      throw new Error('Target branchId is required')
    }

    const lead = await Lead.findOne({
      _id: req.params.leadId,
      ...(req.tenantFilter || {}),
    })
    if (!lead) {
      res.status(404)
      throw new Error('Lead not found')
    }

    const result = await transferLeadManually({
      lead,
      toBranchId,
      toExecutiveId,
      reason: reason || 'Manual branch transfer',
      actorId: req.user._id,
    })

    res.json(result)
  } catch (err) {
    next(err)
  }
}

export async function reassignBranchLeads(req, res, next) {
  try {
    const { fromBranchId, ignoreWorkingHours = false } = req.body
    if (!fromBranchId) {
      res.status(400)
      throw new Error('fromBranchId is required')
    }

    const leads = await Lead.find({
      companyId: req.tenantCompanyId,
      branchId: fromBranchId,
      status: { $nin: ['Closed Won', 'Closed Lost'] },
    })

    const results = []
    for (const lead of leads) {
      try {
        const routed = await routeLeadToNearestBranch({
          companyId: lead.companyId,
          lead,
          actorId: req.user._id,
          ignoreWorkingHours: Boolean(ignoreWorkingHours),
        })
        results.push({ leadId: lead._id, toBranch: routed.selectedBranch.name, status: 'reassigned' })
      } catch (err) {
        results.push({ leadId: lead._id, status: 'skipped', reason: err.message })
      }
    }

    res.json({ processed: leads.length, results })
  } catch (err) {
    next(err)
  }
}

export async function listRoutingLogs(req, res, next) {
  try {
    const filter = {}
    if (req.tenantCompanyId) filter.companyId = req.tenantCompanyId
    if (req.query.leadId) filter.leadId = req.query.leadId

    const logs = await LeadRoutingLog.find(filter)
      .populate('leadId', 'name leadCode phone preferredLocation preferredCity preferredPinCode')
      .populate('fromBranchId', 'name city')
      .populate('toBranchId', 'name city')
      .populate('assignedExecutiveId', 'name email')
      .populate('actorId', 'name role')
      .sort({ createdAt: -1 })
      .limit(50)

    res.json(logs)
  } catch (err) {
    next(err)
  }
}

export async function geocodeLocationLookup(req, res, next) {
  try {
    const { address, locality, city, state, pinCode } = req.body
    const coords = await geocodeAddress({ address, locality, city, state, pinCode })
    if (!coords) {
      res.status(404)
      throw new Error('Could not resolve coordinates for that address/PIN')
    }
    res.json(coords)
  } catch (err) {
    next(err)
  }
}

export async function getBranchRoutingReadiness(req, res, next) {
  try {
    const branches = await Branch.find({
      companyId: req.tenantCompanyId,
    }).populate('managerId', 'name email')
    res.json(branches)
  } catch (err) {
    next(err)
  }
}
