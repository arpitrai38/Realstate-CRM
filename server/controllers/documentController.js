import LegalDocument from '../models/LegalDocument.js'
import { logAudit } from '../utils/auditLogger.js'

const AGREEMENT_TEMPLATES = [
  {
    id: 'booking-agreement',
    title: 'Standard Property Booking Agreement',
    body: 'This Booking Agreement is executed between {{COMPANY_NAME}} (Seller/Developer) and {{CUSTOMER_NAME}} for Property {{PROPERTY_TITLE}} ({{PROPERTY_CODE}}) at an agreed consideration of ₹{{FINAL_PRICE}} with initial token of ₹{{TOKEN_AMOUNT}}.',
  },
  {
    id: 'sale-deed-checklist',
    title: 'Registry & Sale Deed Checklist',
    body: 'Required documents: 1. Original Title Deed, 2. Mother Deed / Chain of Title, 3. Encumbrance Certificate, 4. RERA Registration & Occupancy Certificate, 5. Seller & Buyer PAN/Aadhaar KYC, 6. Stamp Duty & Registration Receipt.',
  },
  {
    id: 'rental-lease',
    title: 'Residential Rental Lease Template',
    body: 'Lease executed for 11 months between Property Owner {{OWNER_NAME}} and Tenant {{CUSTOMER_NAME}} for {{PROPERTY_TITLE}} at monthly rent ₹{{MONTHLY_RENT}} and security deposit ₹{{DEPOSIT_AMOUNT}}.',
  },
]

export async function getDocumentSummary(req, res, next) {
  try {
    const scope = { ...(req.tenantFilter || {}) }
    const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

    const [total, pendingVerification, approved, expiringSoon] = await Promise.all([
      LegalDocument.countDocuments(scope),
      LegalDocument.countDocuments({ ...scope, verificationStatus: 'pending' }),
      LegalDocument.countDocuments({ ...scope, verificationStatus: 'approved' }),
      LegalDocument.countDocuments({
        ...scope,
        expiryDate: { $ne: null, $lte: thirtyDaysFromNow, $gte: new Date() },
      }),
    ])

    res.json({ total, pendingVerification, approved, expiringSoon })
  } catch (err) {
    next(err)
  }
}

export function getAgreementTemplates(req, res) {
  res.json(AGREEMENT_TEMPLATES)
}

export async function listDocuments(req, res, next) {
  try {
    const filter = { ...(req.tenantFilter || {}) }
    if (req.query.category) filter.category = req.query.category
    if (req.query.verificationStatus) filter.verificationStatus = req.query.verificationStatus
    if (req.query.expiringSoon === 'true') {
      const thirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      filter.expiryDate = { $ne: null, $lte: thirtyDays }
    }

    const docs = await LegalDocument.find(filter)
      .populate('uploadedBy', 'name role')
      .populate('verifiedBy', 'name role')
      .sort({ createdAt: -1 })

    res.json(docs)
  } catch (err) {
    next(err)
  }
}

export async function uploadDocument(req, res, next) {
  try {
    if (!req.file) {
      res.status(400)
      throw new Error('Document file is required')
    }

    const companyId = req.tenantCompanyId || req.body.companyId
    const fileUrl = `/uploads/legal-docs/${req.file.filename}`
    const doc = await LegalDocument.create({
      companyId,
      branchId: req.tenantBranchId || req.body.branchId || null,
      uploadedBy: req.user._id,
      title: (req.body.title || req.file.originalname).trim(),
      category: req.body.category || 'Agreement',
      linkedEntityType: req.body.linkedEntityType || 'Company',
      linkedEntityId: req.body.linkedEntityId || null,
      fileUrl,
      version: 1,
      versions: [
        {
          version: 1,
          fileUrl,
          uploadedBy: req.user._id,
          note: req.body.note || 'Initial upload',
        },
      ],
      expiryDate: req.body.expiryDate ? new Date(req.body.expiryDate) : null,
    })

    res.status(201).json(doc)
  } catch (err) {
    next(err)
  }
}

export async function uploadNewVersion(req, res, next) {
  try {
    if (!req.file) {
      res.status(400)
      throw new Error('Document file is required')
    }

    const doc = await LegalDocument.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!doc) {
      res.status(404)
      throw new Error('Document not found')
    }

    const nextVersion = (doc.version || 1) + 1
    const fileUrl = `/uploads/legal-docs/${req.file.filename}`
    doc.version = nextVersion
    doc.fileUrl = fileUrl
    doc.verificationStatus = 'pending'
    doc.versions.unshift({
      version: nextVersion,
      fileUrl,
      uploadedBy: req.user._id,
      note: req.body.note || `Version ${nextVersion}`,
    })
    await doc.save()

    res.json(doc)
  } catch (err) {
    next(err)
  }
}

export async function verifyDocument(req, res, next) {
  try {
    const { verificationStatus, verificationNote = '' } = req.body
    if (!['approved', 'rejected', 'pending'].includes(verificationStatus)) {
      res.status(400)
      throw new Error('Invalid verification status')
    }

    const doc = await LegalDocument.findOneAndUpdate(
      { _id: req.params.id, ...(req.tenantFilter || {}) },
      {
        verificationStatus,
        verificationNote,
        verifiedBy: req.user._id,
        verifiedAt: new Date(),
      },
      { new: true },
    )
    if (!doc) {
      res.status(404)
      throw new Error('Document not found')
    }

    await logAudit({
      companyId: doc.companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: `DOCUMENT_${verificationStatus.toUpperCase()}`,
      module: 'documents',
      targetId: doc._id,
      ipAddress: req.ip,
    })

    res.json(doc)
  } catch (err) {
    next(err)
  }
}

export async function signDocument(req, res, next) {
  try {
    const signedByName = (req.body.signedByName || req.user.name).trim()
    const doc = await LegalDocument.findOneAndUpdate(
      { _id: req.params.id, ...(req.tenantFilter || {}) },
      {
        signatureStatus: 'signed',
        signedByName,
        signedAt: new Date(),
      },
      { new: true },
    )
    if (!doc) {
      res.status(404)
      throw new Error('Document not found')
    }

    res.json(doc)
  } catch (err) {
    next(err)
  }
}

export async function deleteDocument(req, res, next) {
  try {
    const doc = await LegalDocument.findOneAndDelete({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!doc) {
      res.status(404)
      throw new Error('Document not found')
    }
    res.json({ message: 'Document deleted', id: doc._id })
  } catch (err) {
    next(err)
  }
}
