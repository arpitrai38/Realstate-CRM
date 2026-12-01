import Lead from '../models/Lead.js'
import Property from '../models/Property.js'
import PropertyOwner from '../models/PropertyOwner.js'
import { logAudit } from '../utils/auditLogger.js'

function buildOwnerFilter(req) {
  const filter = { ...(req.tenantFilter || {}) }
  if (req.query.kycStatus) {
    filter['kyc.kycStatus'] = req.query.kycStatus
  }
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { phone: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } },
      { city: { $regex: req.query.search, $options: 'i' } },
    ]
  }
  return filter
}

export async function listOwners(req, res, next) {
  try {
    const filter = buildOwnerFilter(req)
    const owners = await PropertyOwner.find(filter).sort({ createdAt: -1 }).lean()

    const ownerIds = owners.map((o) => o._id)
    const propertyCounts = await Property.aggregate([
      { $match: { ownerId: { $in: ownerIds } } },
      { $group: { _id: '$ownerId', count: { $sum: 1 } } },
    ])
    const countMap = new Map(propertyCounts.map((c) => [c._id.toString(), c.count]))

    res.json(
      owners.map((o) => ({
        ...o,
        propertiesCount: countMap.get(o._id.toString()) || 0,
      })),
    )
  } catch (err) {
    next(err)
  }
}

export async function getOwnerDetails(req, res, next) {
  try {
    const owner = await PropertyOwner.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    }).populate('communicationHistory.loggedBy', 'name role')

    if (!owner) {
      res.status(404)
      throw new Error('Property owner not found')
    }

    const properties = await Property.find({
      companyId: owner.companyId,
      ownerId: owner._id,
    }).sort({ createdAt: -1 })

    const propertyIds = properties.map((p) => p._id)
    const inquiriesCount = await Lead.countDocuments({
      companyId: owner.companyId,
      interestedProperty: { $in: propertyIds },
    })

    res.json({
      owner,
      properties,
      stats: {
        totalProperties: properties.length,
        availableProperties: properties.filter((p) => p.status === 'Available').length,
        soldOrRented: properties.filter((p) => ['Sold', 'Rented'].includes(p.status)).length,
        inquiriesCount,
      },
    })
  } catch (err) {
    next(err)
  }
}

export async function createOwner(req, res, next) {
  try {
    const payload = {
      ...req.body,
      companyId: req.tenantCompanyId || req.body.companyId,
      branchId: req.tenantBranchId || req.body.branchId || null,
    }

    const owner = await PropertyOwner.create(payload)

    await logAudit({
      companyId: owner.companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'OWNER_CREATED',
      module: 'owners',
      targetId: owner._id,
      details: { name: owner.name, phone: owner.phone },
      ipAddress: req.ip,
    })

    res.status(201).json(owner)
  } catch (err) {
    next(err)
  }
}

export async function updateOwner(req, res, next) {
  try {
    const payload = { ...req.body }
    delete payload.companyId

    const owner = await PropertyOwner.findOneAndUpdate(
      { _id: req.params.id, ...(req.tenantFilter || {}) },
      payload,
      { new: true, runValidators: true },
    )

    if (!owner) {
      res.status(404)
      throw new Error('Property owner not found')
    }

    res.json(owner)
  } catch (err) {
    next(err)
  }
}

export async function deleteOwner(req, res, next) {
  try {
    const owner = await PropertyOwner.findOneAndDelete({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!owner) {
      res.status(404)
      throw new Error('Property owner not found')
    }
    res.json({ message: 'Property owner deleted', id: owner._id })
  } catch (err) {
    next(err)
  }
}

export async function uploadOwnerDocument(req, res, next) {
  try {
    if (!req.file) {
      res.status(400)
      throw new Error('Document file is required')
    }

    const owner = await PropertyOwner.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!owner) {
      res.status(404)
      throw new Error('Property owner not found')
    }

    owner.documents.push({
      title: (req.body.title || req.file.originalname).trim(),
      category: req.body.category || 'KYC',
      fileUrl: `/uploads/owner-docs/${req.file.filename}`,
    })
    await owner.save()

    res.status(201).json(owner.documents)
  } catch (err) {
    next(err)
  }
}

export async function addOwnerCommunication(req, res, next) {
  try {
    const { channel = 'Note', summary } = req.body
    if (!summary) {
      res.status(400)
      throw new Error('Communication summary is required')
    }

    const owner = await PropertyOwner.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!owner) {
      res.status(404)
      throw new Error('Property owner not found')
    }

    owner.communicationHistory.unshift({
      channel,
      summary: summary.trim(),
      loggedBy: req.user._id,
    })
    await owner.save()

    res.status(201).json(owner.communicationHistory)
  } catch (err) {
    next(err)
  }
}
