import Company from '../models/Company.js'
import Property from '../models/Property.js'
import { logAudit } from '../utils/auditLogger.js'

function buildPropertyFilter(req) {
  const filter = { ...(req.tenantFilter || {}) }
  const {
    category,
    propertyType,
    transactionType,
    status,
    city,
    branchId,
    ownerId,
    minPrice,
    maxPrice,
    minBhk,
    isFeatured,
    verificationStatus,
    search,
  } = req.query

  if (category) filter.category = category
  if (propertyType) filter.propertyType = propertyType
  if (transactionType) filter.transactionType = transactionType
  if (status) {
    filter.status = status
  } else {
    filter.status = { $ne: 'Archived' }
  }
  if (city) filter.city = { $regex: city, $options: 'i' }
  if (branchId && !filter.branchId) filter.branchId = branchId
  if (ownerId) filter.ownerId = ownerId
  if (isFeatured !== undefined) filter.isFeatured = isFeatured === 'true'
  if (verificationStatus) filter.verificationStatus = verificationStatus

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {}
    if (minPrice !== undefined && minPrice !== '') filter.price.$gte = Number(minPrice)
    if (maxPrice !== undefined && maxPrice !== '') filter.price.$lte = Number(maxPrice)
  }

  if (minBhk !== undefined && minBhk !== '') {
    filter.bhk = { $gte: Number(minBhk) }
  }

  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { propertyCode: { $regex: search, $options: 'i' } },
      { location: { $regex: search, $options: 'i' } },
      { city: { $regex: search, $options: 'i' } },
    ]
  }

  return filter
}

export async function getPropertySummary(req, res, next) {
  try {
    const scope = { ...(req.tenantFilter || {}), status: { $ne: 'Archived' } }
    const [total, available, forSell, forRent, soldOrRented, featured, verified] = await Promise.all([
      Property.countDocuments(scope),
      Property.countDocuments({ ...scope, status: 'Available' }),
      Property.countDocuments({ ...scope, transactionType: { $in: ['Sell', 'Buy'] } }),
      Property.countDocuments({ ...scope, transactionType: 'Rent' }),
      Property.countDocuments({ ...scope, status: { $in: ['Sold', 'Rented'] } }),
      Property.countDocuments({ ...scope, isFeatured: true }),
      Property.countDocuments({ ...scope, verificationStatus: 'verified' }),
    ])

    res.json({ total, available, forSell, forRent, soldOrRented, featured, verified })
  } catch (err) {
    next(err)
  }
}

export async function listProperties(req, res, next) {
  try {
    const filter = buildPropertyFilter(req)
    const properties = await Property.find(filter)
      .populate('ownerId', 'name phone kyc')
      .populate('branchId', 'name city code')
      .populate('assignedAgentId', 'name email role')
      .sort({ createdAt: -1 })

    res.json(properties)
  } catch (err) {
    next(err)
  }
}

export async function compareProperties(req, res, next) {
  try {
    const rawIds = String(req.query.ids || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4)

    if (rawIds.length === 0) {
      return res.json([])
    }

    const properties = await Property.find({
      _id: { $in: rawIds },
      ...(req.tenantFilter || {}),
    })
      .populate('ownerId', 'name phone')
      .populate('branchId', 'name city')

    return res.json(properties)
  } catch (err) {
    return next(err)
  }
}

export async function getPropertyById(req, res, next) {
  try {
    const property = await Property.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
      .populate('ownerId', 'name phone email kyc ownershipType')
      .populate('branchId', 'name city code address')
      .populate('assignedAgentId', 'name email phone role')
      .populate('verifiedBy', 'name email')

    if (!property) {
      res.status(404)
      throw new Error('Property not found')
    }

    res.json(property)
  } catch (err) {
    next(err)
  }
}

export async function createProperty(req, res, next) {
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

    const currentCount = await Property.countDocuments({ companyId, status: { $ne: 'Archived' } })
    if (currentCount >= (company.usageLimits?.maxProperties || 100)) {
      res.status(403)
      throw new Error('Property limit reached for your subscription plan')
    }

    const propertyCode =
      req.body.propertyCode?.trim().toUpperCase() || `PROP-${Date.now().toString().slice(-5)}`

    const bhk = Number(req.body.bhk ?? req.body.bedrooms) || 0
    const areaSqFt =
      Number(req.body.superBuiltUpArea || req.body.builtUpArea || req.body.carpetArea || req.body.areaSqFt) ||
      0

    const payload = {
      ...req.body,
      companyId,
      branchId: req.tenantBranchId || req.body.branchId || null,
      ownerId: req.body.ownerId || null,
      assignedAgentId: req.body.assignedAgentId || req.user._id,
      propertyCode,
      bhk,
      bedrooms: bhk,
      areaSqFt,
      priceHistory: [
        {
          price: Number(req.body.price) || 0,
          changedBy: req.user._id,
          note: 'Initial listing price',
        },
      ],
    }

    const created = await Property.create(payload)

    await logAudit({
      companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'PROPERTY_CREATED',
      module: 'properties',
      targetId: created._id,
      details: { propertyCode: created.propertyCode, title: created.title, price: created.price },
      ipAddress: req.ip,
    })

    const populated = await Property.findById(created._id)
      .populate('ownerId', 'name phone')
      .populate('branchId', 'name city code')
      .populate('assignedAgentId', 'name email role')

    res.status(201).json(populated)
  } catch (err) {
    next(err)
  }
}

export async function updateProperty(req, res, next) {
  try {
    const existing = await Property.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!existing) {
      res.status(404)
      throw new Error('Property not found')
    }

    const payload = { ...req.body }
    delete payload.companyId
    delete payload.priceHistory

    if (payload.bhk !== undefined) {
      payload.bedrooms = Number(payload.bhk) || 0
    }
    if (payload.superBuiltUpArea || payload.builtUpArea || payload.carpetArea) {
      payload.areaSqFt = Number(
        payload.superBuiltUpArea || payload.builtUpArea || payload.carpetArea,
      )
    }

    if (payload.price !== undefined && Number(payload.price) !== existing.price) {
      existing.priceHistory.push({
        price: Number(payload.price),
        changedBy: req.user._id,
        note: payload.priceNote || 'Price updated',
      })
    }

    Object.assign(existing, payload)
    await existing.save()

    await logAudit({
      companyId: existing.companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'PROPERTY_UPDATED',
      module: 'properties',
      targetId: existing._id,
      details: { propertyCode: existing.propertyCode },
      ipAddress: req.ip,
    })

    const populated = await Property.findById(existing._id)
      .populate('ownerId', 'name phone')
      .populate('branchId', 'name city code')
      .populate('assignedAgentId', 'name email role')

    res.json(populated)
  } catch (err) {
    next(err)
  }
}

export async function uploadPropertyImages(req, res, next) {
  try {
    if (!req.files || req.files.length === 0) {
      res.status(400)
      throw new Error('At least one image is required')
    }

    const property = await Property.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!property) {
      res.status(404)
      throw new Error('Property not found')
    }

    const urls = req.files.map((file) => `/uploads/properties/${file.filename}`)
    property.images.push(...urls)
    await property.save()

    res.status(201).json({ images: property.images })
  } catch (err) {
    next(err)
  }
}

export async function uploadFloorPlan(req, res, next) {
  try {
    if (!req.file) {
      res.status(400)
      throw new Error('Floor plan file is required')
    }

    const property = await Property.findOneAndUpdate(
      { _id: req.params.id, ...(req.tenantFilter || {}) },
      { floorPlanUrl: `/uploads/floor-plans/${req.file.filename}` },
      { new: true },
    )
    if (!property) {
      res.status(404)
      throw new Error('Property not found')
    }

    res.json({ floorPlanUrl: property.floorPlanUrl })
  } catch (err) {
    next(err)
  }
}

export async function uploadPropertyDocument(req, res, next) {
  try {
    if (!req.file) {
      res.status(400)
      throw new Error('Document file is required')
    }

    const property = await Property.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!property) {
      res.status(404)
      throw new Error('Property not found')
    }

    property.documents.push({
      title: (req.body.title || req.file.originalname).trim(),
      category: req.body.category || 'Ownership',
      fileUrl: `/uploads/property-docs/${req.file.filename}`,
    })
    await property.save()

    res.status(201).json(property.documents)
  } catch (err) {
    next(err)
  }
}

export async function verifyProperty(req, res, next) {
  try {
    const { verificationStatus } = req.body
    if (!['pending', 'verified', 'rejected'].includes(verificationStatus)) {
      res.status(400)
      throw new Error('Invalid verification status')
    }

    const property = await Property.findOneAndUpdate(
      { _id: req.params.id, ...(req.tenantFilter || {}) },
      {
        verificationStatus,
        verifiedBy: req.user._id,
        verifiedAt: new Date(),
      },
      { new: true },
    )
    if (!property) {
      res.status(404)
      throw new Error('Property not found')
    }

    res.json(property)
  } catch (err) {
    next(err)
  }
}

export async function deleteProperty(req, res, next) {
  try {
    const archive = req.query.archive === 'true'
    const filter = { _id: req.params.id, ...(req.tenantFilter || {}) }

    if (archive) {
      const archived = await Property.findOneAndUpdate(
        filter,
        { status: 'Archived' },
        { new: true },
      )
      if (!archived) {
        res.status(404)
        throw new Error('Property not found')
      }
      return res.json({ message: 'Property archived', id: archived._id })
    }

    const deleted = await Property.findOneAndDelete(filter)
    if (!deleted) {
      res.status(404)
      throw new Error('Property not found')
    }
    return res.json({ message: 'Property deleted', id: deleted._id })
  } catch (err) {
    return next(err)
  }
}
