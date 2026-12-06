import fs from 'node:fs/promises'
import path from 'node:path'
import { ROLES } from '../config/roles.js'
import { UPLOADS_ROOT } from '../middleware/uploadMiddleware.js'
import Branch from '../models/Branch.js'
import Company from '../models/Company.js'
import Customer from '../models/Customer.js'
import EmployeeProfile from '../models/EmployeeProfile.js'
import Lead from '../models/Lead.js'
import Property from '../models/Property.js'
import User from '../models/User.js'
import { logAudit } from '../utils/auditLogger.js'
import { ALLOWED_DOC_TYPES, getBusinessDocumentError, normalizeDocumentNumber } from '../utils/documentUtils.js'
import { assertStrongPassword } from '../utils/passwordUtils.js'
import { resolveEffectivePermissions } from '../utils/permissionUtils.js'
import {
  generateRandomToken,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokenUtils.js'

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function formatUserResponse(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    companyId: user.companyId,
    branchId: user.branchId,
    customRoleId: user.customRoleId,
    avatarUrl: user.avatarUrl || '',
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
  }
}

async function resolveRoleLinkedProfile(user) {
  if (user.role === ROLES.CUSTOMER) {
    return Customer.findOne({ companyId: user.companyId, userId: user._id }).select(
      'customerCode city address preferredLocation preferredPropertyType budget',
    )
  }
  if (user.role !== ROLES.SUPER_ADMIN && user.companyId) {
    return EmployeeProfile.findOne({ companyId: user.companyId, userId: user._id })
      .populate('branchId', 'name city code')
      .select('employeeCode department designation teamName branchId profilePhotoUrl')
  }
  return null
}

export async function registerCompany(req, res, next) {
  try {
    const {
      companyName,
      companyEmail,
      companyPhone,
      address = '',
      city = '',
      state = '',
      pinCode = '',
      gstNumber = '',
      verificationDocType = 'GST',
      verificationDocNumber = '',
      adminName,
      adminEmail,
      adminPhone = '',
      password,
    } = req.body

    if (!companyName || !companyEmail || !companyPhone || !adminName || !adminEmail || !password) {
      res.status(400)
      throw new Error('Company details, admin details, and password are required')
    }

    assertStrongPassword(res, password, 'Admin password')

    const effectiveDocNumber = normalizeDocumentNumber(verificationDocNumber || gstNumber)
    const docCategory = ALLOWED_DOC_TYPES.includes(verificationDocType) ? verificationDocType : 'GST'
    const docError = effectiveDocNumber ? getBusinessDocumentError(docCategory, effectiveDocNumber) : null
    const hasUploadedDoc = Boolean(req.file)

    if (docError) {
      res.status(400)
      throw new Error(docError)
    }

    if (!effectiveDocNumber && !hasUploadedDoc) {
      res.status(400)
      throw new Error(
        'Please enter a valid Business Document / GST / RERA number or upload your verification document to activate your company immediately.',
      )
    }

    const normalizedCompanyEmail = companyEmail.toLowerCase().trim()
    const normalizedAdminEmail = adminEmail.toLowerCase().trim()

    const [existingCompany, existingUser] = await Promise.all([
      Company.findOne({ email: normalizedCompanyEmail }),
      User.findOne({ email: normalizedAdminEmail }),
    ])

    if (existingCompany) {
      res.status(409)
      throw new Error('A company with this email is already registered')
    }

    if (existingUser) {
      res.status(409)
      throw new Error('A user with this admin email already exists')
    }

    const baseSlug = slugify(companyName) || 'company'
    const slugExists = await Company.exists({ slug: baseSlug })
    const slug = slugExists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug
    const now = new Date()

    const documents = hasUploadedDoc
      ? [
          {
            title: `${docCategory} Verification Document`,
            category: docCategory,
            fileUrl: `/uploads/company-docs/${req.file.filename}`,
            uploadedAt: now,
          },
        ]
      : []

    const company = await Company.create({
      name: companyName.trim(),
      slug,
      email: normalizedCompanyEmail,
      phone: companyPhone.trim(),
      address,
      city,
      state,
      pinCode,
      gstNumber: docCategory === 'GST' && effectiveDocNumber ? effectiveDocNumber : gstNumber,
      documents,
      status: 'approved',
      statusReason: 'Self-verified via business document onboarding',
      approvedAt: now,
      verification: {
        isVerified: true,
        method: 'self_document',
        documentType: docCategory,
        documentNumber: effectiveDocNumber || (hasUploadedDoc ? 'FILE-VERIFIED' : ''),
        verifiedAt: now,
      },
    })

    const passwordHash = await User.hashPassword(password)
    const adminUser = await User.create({
      companyId: company._id,
      name: adminName.trim(),
      email: normalizedAdminEmail,
      phone: adminPhone || companyPhone,
      passwordHash,
      role: ROLES.COMPANY_ADMIN,
      isActive: true,
    })

    const accessToken = signAccessToken(adminUser)
    const refreshToken = signRefreshToken(adminUser)
    adminUser.refreshTokens = [
      {
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
        userAgent: req.headers['user-agent'] || '',
      },
    ]
    adminUser.lastLoginAt = now
    await adminUser.save()

    const permissions = await resolveEffectivePermissions(adminUser)

    await logAudit({
      companyId: company._id,
      actorId: adminUser._id,
      actorRole: adminUser.role,
      action: 'COMPANY_REGISTERED_AND_VERIFIED',
      module: 'companies',
      targetId: company._id,
      details: {
        companyName: company.name,
        status: company.status,
        docCategory,
        hasUploadedDoc,
      },
      ipAddress: req.ip,
    })

    res.status(201).json({
      message: `Company documents verified and workspace activated! You can use EstateFlow immediately with ${adminUser.email}.`,
      accessToken,
      refreshToken,
      user: formatUserResponse(adminUser),
      company: {
        id: company._id,
        name: company.name,
        email: company.email,
        status: company.status,
        subscriptionPlan: company.subscriptionPlan,
        settings: company.settings,
        verification: company.verification,
      },
      permissions,
    })
  } catch (err) {
    next(err)
  }
}

export async function listApprovedCompaniesPublic(req, res, next) {
  try {
    const companies = await Company.find({ status: 'approved' })
      .select('_id name slug city')
      .sort({ name: 1 })
    res.json(companies)
  } catch (err) {
    next(err)
  }
}

export async function getPublicStats(req, res, next) {
  try {
    const [companiesCount, branchesCount, propertiesCount, leadsCount, pipelineAgg] =
      await Promise.all([
        Company.countDocuments({ status: 'approved' }),
        Branch.countDocuments({ isActive: true }),
        Property.countDocuments({ status: { $ne: 'Archived' } }),
        Lead.countDocuments(),
        Property.aggregate([
          { $match: { status: { $in: ['Available', 'Reserved'] } } },
          { $group: { _id: null, total: { $sum: '$price' } } },
        ]),
      ])

    res.json({
      companiesCount,
      branchesCount,
      propertiesCount,
      leadsCount,
      pipelineValue: pipelineAgg[0]?.total || 0,
    })
  } catch (err) {
    next(err)
  }
}

export async function registerCustomer(req, res, next) {
  try {
    const { companyId, companySlug, name, email, phone, password, city = '' } = req.body
    if ((!companyId && !companySlug) || !name || !email || !phone || !password) {
      res.status(400)
      throw new Error('Company, name, email, phone, and password are required')
    }

    assertStrongPassword(res, password, 'Password')

    const company = companyId
      ? await Company.findOne({ _id: companyId, status: 'approved' })
      : await Company.findOne({ slug: String(companySlug).toLowerCase(), status: 'approved' })
    if (!company) {
      res.status(404)
      throw new Error('Approved company not found')
    }

    const normalizedEmail = email.toLowerCase().trim()
    if (await User.exists({ email: normalizedEmail })) {
      res.status(409)
      throw new Error('An account with this email already exists')
    }

    const passwordHash = await User.hashPassword(password)
    const user = await User.create({
      companyId: company._id,
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      passwordHash,
      role: ROLES.CUSTOMER,
      isActive: true,
    })

    const customer = await Customer.create({
      companyId: company._id,
      userId: user._id,
      customerCode: `CUST-${Date.now().toString().slice(-5)}`,
      name: user.name,
      email: user.email,
      phone: user.phone,
      city,
    })

    res.status(201).json({
      message: 'Customer account created. You can now sign in to the Customer Portal.',
      user: formatUserResponse(user),
      customer,
    })
  } catch (err) {
    next(err)
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      res.status(400)
      throw new Error('Email and password are required')
    }

    const normalizedEmail = email.toLowerCase().trim()
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+passwordHash +refreshTokens',
    )

    if (!user) {
      const companyByEmail = await Company.exists({ email: normalizedEmail })
      if (companyByEmail) {
        res.status(401)
        throw new Error('Please sign in with your Admin Login Email instead of the Company Email')
      }
      res.status(401)
      throw new Error('Invalid email or password')
    }

    if (!(await user.comparePassword(password))) {
      res.status(401)
      throw new Error('Invalid email or password')
    }

    if (!user.isActive) {
      res.status(403)
      throw new Error('Your account has been deactivated')
    }

    let company = null
    if (user.role !== ROLES.SUPER_ADMIN) {
      company = await Company.findById(user.companyId)
      if (!company) {
        res.status(403)
        throw new Error('Associated company not found')
      }
      if (company.status !== 'approved') {
        res.status(403)
        throw new Error(
          company.status === 'pending'
            ? 'Company documents are not verified yet. Please verify your business documents under Verify Docs on the Register Company page to activate immediately.'
            : `Company status is "${company.status}". Access is restricted.`,
        )
      }
    }

    const accessToken = signAccessToken(user)
    const refreshToken = signRefreshToken(user)
    const refreshHash = hashToken(refreshToken)

    user.refreshTokens = [
      ...user.refreshTokens.filter((entry) => entry.expiresAt > new Date()).slice(-4),
      {
        tokenHash: refreshHash,
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
        userAgent: req.headers['user-agent'] || '',
      },
    ]
    user.lastLoginAt = new Date()
    user.loginHistory = [
      ...user.loginHistory.slice(-9),
      {
        loggedInAt: new Date(),
        ipAddress: req.ip || '',
        userAgent: req.headers['user-agent'] || '',
      },
    ]
    await user.save()

    const permissions = await resolveEffectivePermissions(user)

    await logAudit({
      companyId: user.companyId,
      actorId: user._id,
      actorRole: user.role,
      action: 'LOGIN',
      module: 'auth',
      targetId: user._id,
      ipAddress: req.ip,
    })

    res.json({
      accessToken,
      refreshToken,
      user: formatUserResponse(user),
      company: company
        ? {
            id: company._id,
            name: company.name,
            status: company.status,
            subscriptionPlan: company.subscriptionPlan,
            settings: company.settings,
          }
        : null,
      permissions,
    })
  } catch (err) {
    next(err)
  }
}

export async function refreshAccessToken(req, res, next) {
  try {
    const rawRefreshToken = req.body?.refreshToken || req.cookies?.refreshToken
    if (!rawRefreshToken) {
      res.status(401)
      throw new Error('Refresh token is required')
    }

    let payload
    try {
      payload = verifyRefreshToken(rawRefreshToken)
    } catch {
      res.status(401)
      throw new Error('Invalid or expired refresh token')
    }

    const user = await User.findById(payload.sub).select('+refreshTokens')
    if (!user || !user.isActive) {
      res.status(401)
      throw new Error('User session is no longer active')
    }

    const incomingHash = hashToken(rawRefreshToken)
    const tokenRecord = user.refreshTokens.find(
      (entry) => entry.tokenHash === incomingHash && entry.expiresAt > new Date(),
    )
    if (!tokenRecord) {
      res.status(401)
      throw new Error('Refresh session revoked or expired')
    }

    const nextAccessToken = signAccessToken(user)
    const nextRefreshToken = signRefreshToken(user)

    user.refreshTokens = [
      ...user.refreshTokens.filter((entry) => entry.tokenHash !== incomingHash && entry.expiresAt > new Date()),
      {
        tokenHash: hashToken(nextRefreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
        userAgent: req.headers['user-agent'] || '',
      },
    ]
    await user.save()

    res.json({
      accessToken: nextAccessToken,
      refreshToken: nextRefreshToken,
    })
  } catch (err) {
    next(err)
  }
}

export async function logout(req, res, next) {
  try {
    const rawRefreshToken = req.body?.refreshToken || req.cookies?.refreshToken
    if (rawRefreshToken && req.user) {
      const user = await User.findById(req.user._id).select('+refreshTokens')
      if (user) {
        const incomingHash = hashToken(rawRefreshToken)
        user.refreshTokens = user.refreshTokens.filter((entry) => entry.tokenHash !== incomingHash)
        await user.save()
      }
    }

    if (req.user) {
      await logAudit({
        companyId: req.user.companyId,
        actorId: req.user._id,
        actorRole: req.user.role,
        action: 'LOGOUT',
        module: 'auth',
        targetId: req.user._id,
        ipAddress: req.ip,
      })
    }

    res.json({ message: 'Logged out successfully' })
  } catch (err) {
    next(err)
  }
}

export async function getMe(req, res, next) {
  try {
    const profile = await resolveRoleLinkedProfile(req.user)
    const userPayload = formatUserResponse(req.user)
    if (!userPayload.avatarUrl && profile?.profilePhotoUrl) {
      userPayload.avatarUrl = profile.profilePhotoUrl
    }

    res.json({
      user: userPayload,
      company: req.company
        ? {
            id: req.company._id,
            name: req.company.name,
            status: req.company.status,
            subscriptionPlan: req.company.subscriptionPlan,
            settings: req.company.settings,
            verification: req.company.verification,
          }
        : null,
      profile,
      permissions: req.permissions,
      impersonatedBy: req.impersonatedBy || null,
    })
  } catch (err) {
    next(err)
  }
}

export async function updateMyProfile(req, res, next) {
  try {
    const {
      name,
      phone,
      email,
      department,
      designation,
      city,
      address,
      preferredLocation,
      preferredPropertyType,
    } = req.body

    const user = await User.findById(req.user._id)
    if (!user) {
      res.status(404)
      throw new Error('User not found')
    }

    if (name !== undefined) {
      const trimmed = String(name).trim()
      if (!trimmed) {
        res.status(400)
        throw new Error('Name cannot be empty')
      }
      user.name = trimmed
    }

    if (phone !== undefined) {
      user.phone = String(phone).trim()
    }

    if (email !== undefined) {
      const normalized = String(email).toLowerCase().trim()
      if (!normalized) {
        res.status(400)
        throw new Error('Email cannot be empty')
      }
      if (normalized !== user.email) {
        const exists = await User.exists({ _id: { $ne: user._id }, email: normalized })
        if (exists) {
          res.status(409)
          throw new Error('This email is already used by another account')
        }
        user.email = normalized
      }
    }

    await user.save()

    if (user.role === ROLES.CUSTOMER) {
      const custUpdates = {
        name: user.name,
        phone: user.phone || 'N/A',
        email: user.email,
      }
      if (city !== undefined) custUpdates.city = String(city).trim()
      if (address !== undefined) custUpdates.address = String(address).trim()
      if (preferredLocation !== undefined) custUpdates.preferredLocation = String(preferredLocation).trim()
      if (preferredPropertyType !== undefined) {
        custUpdates.preferredPropertyType = String(preferredPropertyType).trim()
      }
      await Customer.findOneAndUpdate(
        { companyId: user.companyId, userId: user._id },
        { $set: custUpdates },
      )
    } else if (user.role !== ROLES.SUPER_ADMIN && user.companyId) {
      const empUpdates = {}
      if (department !== undefined) empUpdates.department = String(department).trim()
      if (designation !== undefined) empUpdates.designation = String(designation).trim()
      if (Object.keys(empUpdates).length > 0) {
        await EmployeeProfile.findOneAndUpdate(
          { companyId: user.companyId, userId: user._id },
          { $set: empUpdates },
        )
      }
    }

    const profile = await resolveRoleLinkedProfile(user)

    await logAudit({
      companyId: user.companyId,
      actorId: user._id,
      actorRole: user.role,
      action: 'PROFILE_UPDATED',
      module: 'auth',
      targetId: user._id,
      ipAddress: req.ip,
    })

    res.json({
      message: 'Profile updated successfully.',
      user: formatUserResponse(user),
      profile,
    })
  } catch (err) {
    next(err)
  }
}

async function removeLocalAvatarFile(avatarUrl) {
  if (!avatarUrl || !avatarUrl.startsWith('/uploads/avatars/')) return
  const safeName = path.basename(avatarUrl)
  await fs.unlink(path.join(UPLOADS_ROOT, 'avatars', safeName)).catch(() => {})
}

async function syncEmployeeAvatar(user, avatarUrl) {
  if (user && user.companyId && ![ROLES.SUPER_ADMIN, ROLES.CUSTOMER].includes(user.role)) {
    await EmployeeProfile.findOneAndUpdate(
      { companyId: user.companyId, userId: user._id },
      { profilePhotoUrl: avatarUrl },
    )
  }
}

export async function uploadMyAvatar(req, res, next) {
  try {
    if (!req.file) {
      res.status(400)
      throw new Error('Profile image file is required')
    }

    const existing = await User.findById(req.user._id).select('avatarUrl')
    const avatarUrl = `/uploads/avatars/${req.file.filename}`
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatarUrl },
      { new: true },
    )

    await syncEmployeeAvatar(user, avatarUrl)
    if (existing?.avatarUrl && existing.avatarUrl !== avatarUrl) {
      await removeLocalAvatarFile(existing.avatarUrl)
    }

    res.json({
      message: 'Profile photo updated.',
      avatarUrl,
      user: formatUserResponse(user),
    })
  } catch (err) {
    next(err)
  }
}

export async function deleteMyAvatar(req, res, next) {
  try {
    const existing = await User.findById(req.user._id).select('avatarUrl')
    const previousAvatar = existing?.avatarUrl || ''
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatarUrl: '' },
      { new: true },
    )

    await syncEmployeeAvatar(user, '')
    await removeLocalAvatarFile(previousAvatar)

    await logAudit({
      companyId: user?.companyId || null,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'AVATAR_REMOVED',
      module: 'auth',
      targetId: req.user._id,
      ipAddress: req.ip,
    })

    res.json({
      message: 'Profile photo removed.',
      avatarUrl: '',
      user: formatUserResponse(user),
    })
  } catch (err) {
    next(err)
  }
}

export async function changeMyPassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body
    if (!currentPassword || !newPassword) {
      res.status(400)
      throw new Error('Current password and new password are required')
    }

    assertStrongPassword(res, newPassword, 'New password')

    const user = await User.findById(req.user._id).select('+passwordHash')
    if (!user || !(await user.comparePassword(currentPassword))) {
      res.status(401)
      throw new Error('Current password is incorrect')
    }

    user.passwordHash = await User.hashPassword(newPassword)
    await user.save()

    await logAudit({
      companyId: user.companyId,
      actorId: user._id,
      actorRole: user.role,
      action: 'PASSWORD_CHANGED',
      module: 'auth',
      targetId: user._id,
      ipAddress: req.ip,
    })

    res.json({ message: 'Password updated successfully.' })
  } catch (err) {
    next(err)
  }
}

export async function verifyPendingCompanyDocuments(req, res, next) {
  try {
    const {
      email,
      password,
      verificationDocType = 'GST',
      verificationDocNumber = '',
    } = req.body

    if (!email || !password) {
      res.status(400)
      throw new Error('Admin email and password are required to verify documents')
    }

    const docCategory = ALLOWED_DOC_TYPES.includes(verificationDocType) ? verificationDocType : 'GST'
    const docNum = normalizeDocumentNumber(verificationDocNumber)
    const docError = getBusinessDocumentError(docCategory, docNum)
    if (docError) {
      res.status(400)
      throw new Error(docError)
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash')
    if (!user || !(await user.comparePassword(password))) {
      res.status(401)
      throw new Error('Invalid email or password')
    }

    const company = await Company.findById(user.companyId)
    if (!company) {
      res.status(404)
      throw new Error('Associated company not found')
    }

    if (['rejected', 'suspended'].includes(company.status)) {
      res.status(403)
      throw new Error(`Company is ${company.status} and cannot be self-verified`)
    }

    if (company.status === 'approved' && company.verification?.isVerified) {
      res.status(409)
      throw new Error('This company workspace is already verified and active. Please sign in directly.')
    }

    if (
      docCategory === 'GST' &&
      company.gstNumber &&
      normalizeDocumentNumber(company.gstNumber) !== docNum
    ) {
      res.status(400)
      throw new Error('Entered GSTIN does not match the GST number registered for this company.')
    }

    if (
      company.verification?.documentNumber &&
      company.verification.documentNumber !== 'FILE-VERIFIED' &&
      company.verification.documentType === docCategory &&
      normalizeDocumentNumber(company.verification.documentNumber) !== docNum
    ) {
      res.status(400)
      throw new Error('Entered document number does not match the company document record.')
    }

    const hasUploadedDoc = Boolean(req.file)
    const now = new Date()

    if (hasUploadedDoc) {
      company.documents.push({
        title: `${docCategory} Verification Document`,
        category: docCategory,
        fileUrl: `/uploads/company-docs/${req.file.filename}`,
        uploadedBy: user._id,
        uploadedAt: now,
      })
    }
    if (docCategory === 'GST' && !company.gstNumber) {
      company.gstNumber = docNum
    }
    company.status = 'approved'
    company.statusReason = 'Self-verified via business document'
    company.approvedAt = company.approvedAt || now
    company.verification = {
      isVerified: true,
      method: 'self_document',
      documentType: docCategory,
      documentNumber: docNum,
      verifiedAt: now,
    }
    await company.save()

    await logAudit({
      companyId: company._id,
      actorId: user._id,
      actorRole: user.role,
      action: 'COMPANY_DOCUMENT_SELF_VERIFIED',
      module: 'companies',
      targetId: company._id,
      details: { docCategory, hasUploadedDoc },
      ipAddress: req.ip,
    })

    res.json({
      message: 'Company documents verified and workspace activated! You can now sign in.',
      companyStatus: company.status,
      verification: company.verification,
    })
  } catch (err) {
    next(err)
  }
}

export async function getSecuritySessions(req, res, next) {
  try {
    const user = await User.findById(req.user._id).select('+refreshTokens')
    res.json({
      twoFactorEnabled: Boolean(user.twoFactorEnabled),
      activeSessionsCount: user.refreshTokens?.length || 0,
      loginHistory: [...(user.loginHistory || [])].reverse(),
    })
  } catch (err) {
    next(err)
  }
}

export async function toggleTwoFactor(req, res, next) {
  try {
    const user = await User.findById(req.user._id)
    user.twoFactorEnabled =
      req.body?.enabled !== undefined ? Boolean(req.body.enabled) : !user.twoFactorEnabled
    await user.save()

    await logAudit({
      companyId: user.companyId,
      actorId: user._id,
      actorRole: user.role,
      action: user.twoFactorEnabled ? '2FA_ENABLED' : '2FA_DISABLED',
      module: 'auth',
      targetId: user._id,
      ipAddress: req.ip,
    })

    res.json({ twoFactorEnabled: user.twoFactorEnabled })
  } catch (err) {
    next(err)
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body
    if (!email) {
      res.status(400)
      throw new Error('Email is required')
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() })
    if (!user) {
      return res.json({
        message: 'If an account with that email exists, password reset instructions have been issued.',
      })
    }

    const rawToken = generateRandomToken()
    user.passwordResetTokenHash = hashToken(rawToken)
    user.passwordResetExpiresAt = new Date(Date.now() + 15 * 60 * 1000)
    await user.save()

    return res.json({
      message: 'Password reset token generated.',
      ...(process.env.NODE_ENV !== 'production' && { resetTokenPreview: rawToken }),
    })
  } catch (err) {
    return next(err)
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, newPassword } = req.body
    if (!token || !newPassword) {
      res.status(400)
      throw new Error('Reset token and new password are required')
    }

    assertStrongPassword(res, newPassword, 'New password')

    const tokenHash = hashToken(token)
    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() },
    }).select('+passwordHash +refreshTokens +passwordResetTokenHash +passwordResetExpiresAt')

    if (!user) {
      res.status(400)
      throw new Error('Invalid or expired password reset token')
    }

    user.passwordHash = await User.hashPassword(newPassword)
    user.passwordResetTokenHash = null
    user.passwordResetExpiresAt = null
    user.refreshTokens = []
    await user.save()

    await logAudit({
      companyId: user.companyId,
      actorId: user._id,
      actorRole: user.role,
      action: 'PASSWORD_RESET',
      module: 'auth',
      targetId: user._id,
      ipAddress: req.ip,
    })

    res.json({ message: 'Password updated successfully. You can now sign in.' })
  } catch (err) {
    next(err)
  }
}
