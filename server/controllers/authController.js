import { ROLES } from '../config/roles.js'
import Company from '../models/Company.js'
import Customer from '../models/Customer.js'
import User from '../models/User.js'
import { logAudit } from '../utils/auditLogger.js'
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
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
  }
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
      adminName,
      adminEmail,
      adminPhone = '',
      password,
    } = req.body

    if (!companyName || !companyEmail || !companyPhone || !adminName || !adminEmail || !password) {
      res.status(400)
      throw new Error('Company details, admin details, and password are required')
    }

    if (password.length < 6) {
      res.status(400)
      throw new Error('Password must be at least 6 characters')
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

    const company = await Company.create({
      name: companyName.trim(),
      slug,
      email: normalizedCompanyEmail,
      phone: companyPhone.trim(),
      address,
      city,
      state,
      pinCode,
      gstNumber,
      status: 'pending',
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

    await logAudit({
      companyId: company._id,
      actorId: adminUser._id,
      actorRole: adminUser.role,
      action: 'COMPANY_REGISTERED',
      module: 'companies',
      targetId: company._id,
      details: { companyName: company.name, status: company.status },
      ipAddress: req.ip,
    })

    res.status(201).json({
      message: `Company registered successfully and is pending Super Admin approval. Once approved, sign in using your Admin Email: ${adminUser.email}`,
      company: {
        id: company._id,
        name: company.name,
        email: company.email,
        status: company.status,
      },
      admin: formatUserResponse(adminUser),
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

export async function registerCustomer(req, res, next) {
  try {
    const { companyId, companySlug, name, email, phone, password, city = '' } = req.body
    if ((!companyId && !companySlug) || !name || !email || !phone || !password) {
      res.status(400)
      throw new Error('Company, name, email, phone, and password are required')
    }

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
        throw new Error(`Company status is "${company.status}". Access requires approval.`)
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

export async function getMe(req, res) {
  res.json({
    user: formatUserResponse(req.user),
    company: req.company
      ? {
          id: req.company._id,
          name: req.company.name,
          status: req.company.status,
          subscriptionPlan: req.company.subscriptionPlan,
          settings: req.company.settings,
        }
      : null,
    permissions: req.permissions,
  })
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

    if (newPassword.length < 6) {
      res.status(400)
      throw new Error('Password must be at least 6 characters')
    }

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
