import Branch from '../models/Branch.js'
import Company from '../models/Company.js'
import Customer from '../models/Customer.js'
import Lead, { LEAD_STAGES } from '../models/Lead.js'
import { routeLeadToNearestBranch } from '../services/leadRoutingService.js'
import { logAudit } from '../utils/auditLogger.js'

function computeLeadScore({ priority, budget, email, preferredLocation, source }) {
  let score = 35
  if (priority === 'Hot') score += 30
  else if (priority === 'Warm') score += 15
  if (Number(budget) > 0) score += 15
  if (email) score += 5
  if (preferredLocation) score += 10
  if (source === 'Referral' || source === 'Walk-in') score += 5
  return Math.min(100, score)
}

function buildLeadFilter(req) {
  const filter = { ...(req.tenantFilter || {}) }
  const { status, priority, source, branchId, assignedTo, search } = req.query

  if (status) filter.status = status
  if (priority) filter.priority = priority
  if (source) filter.source = source
  if (branchId && !filter.branchId) filter.branchId = branchId
  if (assignedTo) filter.assignedTo = assignedTo

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { leadCode: { $regex: search, $options: 'i' } },
      { preferredLocation: { $regex: search, $options: 'i' } },
    ]
  }

  return filter
}

async function syncBranchLeadCount(branchId) {
  if (!branchId) return
  const activeCount = await Lead.countDocuments({
    branchId,
    status: { $nin: ['Closed Won', 'Closed Lost'] },
  })
  await Branch.findByIdAndUpdate(branchId, { currentActiveLeadCount: activeCount })
}

export async function getLeadSummary(req, res, next) {
  try {
    const scope = { ...(req.tenantFilter || {}) }
    const [total, hot, closedWon, closedLost, activePipeline] = await Promise.all([
      Lead.countDocuments(scope),
      Lead.countDocuments({ ...scope, priority: 'Hot' }),
      Lead.countDocuments({ ...scope, status: 'Closed Won' }),
      Lead.countDocuments({ ...scope, status: 'Closed Lost' }),
      Lead.countDocuments({ ...scope, status: { $nin: ['Closed Won', 'Closed Lost'] } }),
    ])

    const conversionRate = total > 0 ? Math.round((closedWon / total) * 100) : 0
    res.json({ total, hot, activePipeline, closedWon, closedLost, conversionRate })
  } catch (err) {
    next(err)
  }
}

export async function listLeads(req, res, next) {
  try {
    const leads = await Lead.find(buildLeadFilter(req))
      .populate('branchId', 'name city code')
      .populate('assignedTo', 'name email role')
      .populate('interestedProperty', 'title propertyCode price location status')
      .sort({ createdAt: -1 })

    res.json(leads)
  } catch (err) {
    next(err)
  }
}

export async function getLeadById(req, res, next) {
  try {
    const lead = await Lead.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
      .populate('branchId', 'name city code')
      .populate('assignedTo', 'name email phone role')
      .populate('interestedProperty', 'title propertyCode price location status')
      .populate('convertedCustomerId', 'name customerCode phone email')
      .populate('activityTimeline.actorId', 'name role')
      .populate('followUpHistory.loggedBy', 'name role')

    if (!lead) {
      res.status(404)
      throw new Error('Lead not found')
    }

    res.json(lead)
  } catch (err) {
    next(err)
  }
}

export async function createLead(req, res, next) {
  try {
    const companyId = req.tenantCompanyId || req.body.companyId
    if (!companyId) {
      res.status(400)
      throw new Error('Company context is required')
    }

    const company = await Company.findById(companyId)
    if (!company) {
      res.status(404)
      throw new Error('Company not found')
    }

    const currentCount = await Lead.countDocuments({ companyId })
    if (currentCount >= (company.usageLimits?.maxLeads || 500)) {
      res.status(403)
      throw new Error('Lead limit reached for your subscription plan')
    }

    const normalizedPhone = String(req.body.phone || '').trim()
    const normalizedEmail = String(req.body.email || '').toLowerCase().trim()

    if (!req.body.allowDuplicate && normalizedPhone) {
      const dupFilter = {
        companyId,
        $or: [{ phone: normalizedPhone }, ...(normalizedEmail ? [{ email: normalizedEmail }] : [])],
      }
      const duplicate = await Lead.findOne(dupFilter)
      if (duplicate) {
        res.status(409)
        throw new Error(`Duplicate lead detected (${duplicate.leadCode || duplicate.name})`)
      }
    }

    const branchId = req.tenantBranchId || req.body.branchId || null
    const leadCode = req.body.leadCode?.trim().toUpperCase() || `LD-${Date.now().toString().slice(-5)}`
    const score = computeLeadScore(req.body)

    const lead = await Lead.create({
      ...req.body,
      companyId,
      branchId,
      assignedTo: req.body.assignedTo || req.user._id,
      leadCode,
      score,
      activityTimeline: [
        {
          action: 'LEAD_CREATED',
          description: `Lead added via ${req.body.source || 'Website'}`,
          actorId: req.user._id,
        },
      ],
    })

    await syncBranchLeadCount(branchId)

    if (req.body.autoRoute && !branchId) {
      try {
        await routeLeadToNearestBranch({
          companyId,
          lead,
          customerLocation: req.body.customerCoordinates || null,
          actorId: req.user._id,
        })
      } catch {
        // Leave lead unassigned if no branch is currently eligible
      }
    }

    await logAudit({
      companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'LEAD_CREATED',
      module: 'leads',
      targetId: lead._id,
      details: { leadCode: lead.leadCode, source: lead.source },
      ipAddress: req.ip,
    })

    const populated = await Lead.findById(lead._id)
      .populate('branchId', 'name city code')
      .populate('assignedTo', 'name email role')
      .populate('interestedProperty', 'title propertyCode price location')

    res.status(201).json(populated)
  } catch (err) {
    next(err)
  }
}

export async function importLeadsCsv(req, res, next) {
  try {
    const companyId = req.tenantCompanyId || req.body.companyId
    const rows = Array.isArray(req.body.leads) ? req.body.leads : []
    if (!companyId || rows.length === 0) {
      res.status(400)
      throw new Error('Company context and non-empty leads array are required')
    }

    const existingPhones = new Set(
      (await Lead.find({ companyId }).select('phone').lean()).map((l) => l.phone),
    )

    let createdCount = 0
    const skippedPhones = []

    for (const row of rows.slice(0, 200)) {
      const name = String(row.name || '').trim()
      const phone = String(row.phone || '').trim()
      if (!name || !phone) continue

      if (existingPhones.has(phone)) {
        skippedPhones.push(phone)
        continue
      }

      existingPhones.add(phone)
      await Lead.create({
        companyId,
        branchId: req.tenantBranchId || row.branchId || null,
        assignedTo: req.user._id,
        leadCode: `LD-${Date.now().toString().slice(-4)}${createdCount}`,
        name,
        phone,
        email: String(row.email || '').toLowerCase().trim(),
        source: row.source || 'CSV Import',
        priority: ['Hot', 'Warm', 'Cold'].includes(row.priority) ? row.priority : 'Warm',
        budget: Number(row.budget) || 0,
        preferredLocation: String(row.preferredLocation || '').trim(),
        preferredCity: String(row.preferredCity || '').trim(),
        preferredPinCode: String(row.preferredPinCode || '').trim(),
        propertyRequirements: String(row.propertyRequirements || '').trim(),
        score: computeLeadScore(row),
        activityTimeline: [
          {
            action: 'CSV_IMPORTED',
            description: 'Imported via CSV bulk upload',
            actorId: req.user._id,
          },
        ],
      })
      createdCount += 1
    }

    res.status(201).json({
      createdCount,
      skippedCount: skippedPhones.length,
      skippedPhones,
    })
  } catch (err) {
    next(err)
  }
}

export async function submitPublicInquiry(req, res, next) {
  try {
    const {
      companySlug,
      companyId,
      name,
      phone,
      email = '',
      preferredLocation = '',
      preferredCity = '',
      preferredPinCode = '',
      customerCoordinates = null,
      budget = 0,
      notes = '',
      interestedProperty = null,
    } = req.body

    if ((!companySlug && !companyId) || !name || !phone) {
      res.status(400)
      throw new Error('Company identifier, name, and phone are required')
    }

    const company = companyId
      ? await Company.findOne({ _id: companyId, status: 'approved' })
      : await Company.findOne({ slug: companySlug.toLowerCase(), status: 'approved' })

    if (!company) {
      res.status(404)
      throw new Error('Active company not found')
    }

    const lead = await Lead.create({
      companyId: company._id,
      leadCode: `LD-${Date.now().toString().slice(-5)}`,
      name: name.trim(),
      phone: phone.trim(),
      email: email.toLowerCase().trim(),
      source: 'Website',
      priority: 'Warm',
      budget: Number(budget) || 0,
      preferredLocation,
      preferredCity,
      preferredPinCode,
      ...(customerCoordinates ? { customerCoordinates } : {}),
      interestedProperty: interestedProperty || null,
      notes,
      score: computeLeadScore({ priority: 'Warm', budget, email, preferredLocation, source: 'Website' }),
      activityTimeline: [
        {
          action: 'PUBLIC_INQUIRY',
          description: 'Submitted via website inquiry form',
        },
      ],
    })

    if (customerCoordinates || preferredPinCode || preferredCity || preferredLocation) {
      try {
        await routeLeadToNearestBranch({
          companyId: company._id,
          lead,
          customerLocation: customerCoordinates,
        })
      } catch {
        // Inquiry saved safely even if no branch matches or all are closed
      }
    }

    res.status(201).json({
      message: 'Inquiry received successfully',
      leadCode: lead.leadCode,
      id: lead._id,
      assignedBranchId: lead.branchId || null,
      routingReason: lead.routingReason || '',
    })
  } catch (err) {
    next(err)
  }
}

export async function updateLead(req, res, next) {
  try {
    const existing = await Lead.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!existing) {
      res.status(404)
      throw new Error('Lead not found')
    }

    const payload = { ...req.body }
    delete payload.companyId
    delete payload.activityTimeline
    delete payload.followUpHistory

    if (payload.status && payload.status !== existing.status) {
      existing.activityTimeline.unshift({
        action: 'STAGE_CHANGED',
        description: `${existing.status} to ${payload.status}${payload.lostReason ? ` (${payload.lostReason})` : ''}`,
        actorId: req.user._id,
      })
    }

    const previousBranch = existing.branchId
    Object.assign(existing, payload)
    existing.score = computeLeadScore(existing)
    await existing.save()

    await Promise.all([
      syncBranchLeadCount(previousBranch),
      syncBranchLeadCount(existing.branchId),
    ])

    const populated = await Lead.findById(existing._id)
      .populate('branchId', 'name city code')
      .populate('assignedTo', 'name email role')
      .populate('interestedProperty', 'title propertyCode price location')

    res.json(populated)
  } catch (err) {
    next(err)
  }
}

export async function updateLeadStage(req, res, next) {
  try {
    const { status, lostReason = '' } = req.body
    if (!LEAD_STAGES.includes(status)) {
      res.status(400)
      throw new Error('Invalid pipeline stage')
    }

    const lead = await Lead.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!lead) {
      res.status(404)
      throw new Error('Lead not found')
    }

    const prevStatus = lead.status
    lead.status = status
    if (status === 'Closed Lost' && lostReason) {
      lead.lostReason = lostReason
    }
    lead.activityTimeline.unshift({
      action: 'STAGE_CHANGED',
      description: `${prevStatus} to ${status}${lostReason ? ` (${lostReason})` : ''}`,
      actorId: req.user._id,
    })
    await lead.save()
    await syncBranchLeadCount(lead.branchId)

    res.json(lead)
  } catch (err) {
    next(err)
  }
}

export async function addLeadFollowUp(req, res, next) {
  try {
    const { channel = 'Phone Call', note, outcome = '' } = req.body
    if (!note) {
      res.status(400)
      throw new Error('Follow-up note is required')
    }

    const lead = await Lead.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!lead) {
      res.status(404)
      throw new Error('Lead not found')
    }

    lead.followUpHistory.unshift({
      channel,
      note: note.trim(),
      outcome,
      loggedBy: req.user._id,
    })
    lead.activityTimeline.unshift({
      action: 'FOLLOW_UP_LOGGED',
      description: `${channel}: ${note.trim()}`,
      actorId: req.user._id,
    })
    await lead.save()

    res.status(201).json(lead.followUpHistory)
  } catch (err) {
    next(err)
  }
}

export async function convertLeadToCustomer(req, res, next) {
  try {
    const lead = await Lead.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!lead) {
      res.status(404)
      throw new Error('Lead not found')
    }

    if (lead.convertedCustomerId) {
      const existingCustomer = await Customer.findById(lead.convertedCustomerId)
      return res.json({ message: 'Lead already converted', customer: existingCustomer, lead })
    }

    const customer = await Customer.create({
      companyId: lead.companyId,
      branchId: lead.branchId,
      leadId: lead._id,
      assignedAgentId: lead.assignedTo || req.user._id,
      customerCode: `CUST-${Date.now().toString().slice(-5)}`,
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      city: lead.preferredCity || '',
      budget: lead.budget || 0,
      preferredPropertyType: lead.propertyRequirements || '',
      preferredLocation: lead.preferredLocation || '',
      notes: lead.notes || '',
    })

    lead.convertedCustomerId = customer._id
    lead.status = 'Closed Won'
    lead.activityTimeline.unshift({
      action: 'LEAD_CONVERTED',
      description: `Converted to Customer (${customer.customerCode})`,
      actorId: req.user._id,
    })
    await lead.save()
    await syncBranchLeadCount(lead.branchId)

    await logAudit({
      companyId: lead.companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'LEAD_CONVERTED',
      module: 'leads',
      targetId: lead._id,
      details: { customerId: customer._id, customerCode: customer.customerCode },
      ipAddress: req.ip,
    })

    return res.status(201).json({ customer, lead })
  } catch (err) {
    return next(err)
  }
}

export async function deleteLead(req, res, next) {
  try {
    const lead = await Lead.findOneAndDelete({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!lead) {
      res.status(404)
      throw new Error('Lead not found')
    }
    await syncBranchLeadCount(lead.branchId)
    res.json({ message: 'Lead deleted', id: lead._id })
  } catch (err) {
    next(err)
  }
}
