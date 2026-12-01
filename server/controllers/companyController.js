import { ROLES } from '../config/roles.js'
import AuditLog from '../models/AuditLog.js'
import Booking from '../models/Booking.js'
import Branch from '../models/Branch.js'
import Company from '../models/Company.js'
import Customer from '../models/Customer.js'
import Lead from '../models/Lead.js'
import Payment from '../models/Payment.js'
import Property from '../models/Property.js'
import PropertyOwner from '../models/PropertyOwner.js'
import User from '../models/User.js'
import { logAudit } from '../utils/auditLogger.js'

function resolveTargetCompanyId(req) {
  if (req.user.role === ROLES.SUPER_ADMIN) {
    return req.query.companyId || req.body?.companyId || null
  }
  return req.tenantCompanyId
}

export async function getCompanyProfile(req, res, next) {
  try {
    const companyId = resolveTargetCompanyId(req)
    if (!companyId) {
      res.status(400)
      throw new Error('Company context is required')
    }

    const [company, branchesCount, employeesCount, propertiesCount, leadsCount, activityLogs] =
      await Promise.all([
        Company.findById(companyId),
        Branch.countDocuments({ companyId }),
        User.countDocuments({
          companyId,
          role: { $nin: [ROLES.SUPER_ADMIN, ROLES.CUSTOMER] },
        }),
        Property.countDocuments({ companyId }),
        Lead.countDocuments({ companyId }),
        AuditLog.find({ companyId })
          .sort({ createdAt: -1 })
          .limit(15)
          .populate('actorId', 'name email role'),
      ])

    if (!company) {
      res.status(404)
      throw new Error('Company not found')
    }

    res.json({
      company,
      usage: {
        branches: branchesCount,
        employees: employeesCount,
        properties: propertiesCount,
        leads: leadsCount,
      },
      activityLogs,
    })
  } catch (err) {
    next(err)
  }
}

export async function updateCompanyProfile(req, res, next) {
  try {
    const companyId = resolveTargetCompanyId(req)
    if (!companyId) {
      res.status(400)
      throw new Error('Company context is required')
    }

    const allowedFields = [
      'name',
      'phone',
      'address',
      'city',
      'state',
      'pinCode',
      'gstNumber',
      'settings',
    ]
    const updates = {}
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field]
      }
    }

    const company = await Company.findByIdAndUpdate(companyId, updates, {
      new: true,
      runValidators: true,
    })
    if (!company) {
      res.status(404)
      throw new Error('Company not found')
    }

    await logAudit({
      companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'COMPANY_PROFILE_UPDATED',
      module: 'settings',
      targetId: company._id,
      details: { updatedFields: Object.keys(updates) },
      ipAddress: req.ip,
    })

    res.json(company)
  } catch (err) {
    next(err)
  }
}

export async function uploadCompanyLogo(req, res, next) {
  try {
    const companyId = resolveTargetCompanyId(req)
    if (!companyId) {
      res.status(400)
      throw new Error('Company context is required')
    }
    if (!req.file) {
      res.status(400)
      throw new Error('Logo image file is required')
    }

    const logoUrl = `/uploads/logos/${req.file.filename}`
    const company = await Company.findByIdAndUpdate(
      companyId,
      { logoUrl },
      { new: true },
    )

    if (!company) {
      res.status(404)
      throw new Error('Company not found')
    }

    await logAudit({
      companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'COMPANY_LOGO_UPDATED',
      module: 'settings',
      targetId: company._id,
      ipAddress: req.ip,
    })

    res.json({ logoUrl, company })
  } catch (err) {
    next(err)
  }
}

export async function uploadCompanyDocument(req, res, next) {
  try {
    const companyId = resolveTargetCompanyId(req)
    if (!companyId) {
      res.status(400)
      throw new Error('Company context is required')
    }
    if (!req.file) {
      res.status(400)
      throw new Error('Document file is required')
    }

    const { title, category = 'Other' } = req.body
    const fileUrl = `/uploads/company-docs/${req.file.filename}`

    const company = await Company.findById(companyId)
    if (!company) {
      res.status(404)
      throw new Error('Company not found')
    }

    company.documents.push({
      title: (title || req.file.originalname).trim(),
      category,
      fileUrl,
      uploadedBy: req.user._id,
    })
    await company.save()

    await logAudit({
      companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'COMPANY_DOCUMENT_UPLOADED',
      module: 'documents',
      targetId: company._id,
      details: { title: title || req.file.originalname, category },
      ipAddress: req.ip,
    })

    res.status(201).json(company.documents)
  } catch (err) {
    next(err)
  }
}

export async function deleteCompanyDocument(req, res, next) {
  try {
    const companyId = resolveTargetCompanyId(req)
    if (!companyId) {
      res.status(400)
      throw new Error('Company context is required')
    }

    const company = await Company.findById(companyId)
    if (!company) {
      res.status(404)
      throw new Error('Company not found')
    }

    const doc = company.documents.id(req.params.docId)
    if (!doc) {
      res.status(404)
      throw new Error('Document not found')
    }

    doc.deleteOne()
    await company.save()

    res.json({ message: 'Document removed', documents: company.documents })
  } catch (err) {
    next(err)
  }
}

export async function exportCompanyBackup(req, res, next) {
  try {
    const companyId = resolveTargetCompanyId(req)
    if (!companyId) {
      res.status(400)
      throw new Error('Company context is required')
    }

    const [company, branches, owners, properties, leads, customers, bookings, payments] =
      await Promise.all([
        Company.findById(companyId).lean(),
        Branch.find({ companyId }).lean(),
        PropertyOwner.find({ companyId }).lean(),
        Property.find({ companyId }).lean(),
        Lead.find({ companyId }).lean(),
        Customer.find({ companyId }).lean(),
        Booking.find({ companyId }).lean(),
        Payment.find({ companyId }).lean(),
      ])

    await logAudit({
      companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'COMPANY_BACKUP_EXPORTED',
      module: 'settings',
      ipAddress: req.ip,
    })

    res.json({
      exportedAt: new Date().toISOString(),
      company,
      collections: { branches, owners, properties, leads, customers, bookings, payments },
    })
  } catch (err) {
    next(err)
  }
}
