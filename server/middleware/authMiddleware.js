import { ROLES } from '../config/roles.js'
import Company from '../models/Company.js'
import User from '../models/User.js'
import { resolveEffectivePermissions } from '../utils/permissionUtils.js'
import { verifyAccessToken } from '../utils/tokenUtils.js'

/**
 * Verifies Bearer JWT, ensures user and tenant company are active,
 * and attaches user, company, permissions, and tenant scope to req.
 */
export async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || ''
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401)
      throw new Error('Authentication required')
    }

    const token = authHeader.slice(7).trim()
    let payload
    try {
      payload = verifyAccessToken(token)
    } catch {
      res.status(401)
      throw new Error('Invalid or expired access token')
    }

    const user = await User.findById(payload.sub)
    if (!user || !user.isActive) {
      res.status(401)
      throw new Error('Account is inactive or no longer exists')
    }

    let company = null
    if (user.role !== ROLES.SUPER_ADMIN) {
      if (!user.companyId) {
        res.status(403)
        throw new Error('User is not linked to a company')
      }
      company = await Company.findById(user.companyId)
      if (!company) {
        res.status(403)
        throw new Error('Associated company not found')
      }
      if (company.status !== 'approved') {
        res.status(403)
        throw new Error(`Company account is currently ${company.status}`)
      }
    }

    req.user = user
    req.company = company
    req.permissions = await resolveEffectivePermissions(user)
    req.tenantCompanyId = user.companyId || null
    req.tenantBranchId = req.permissions.branchLevelOnly ? user.branchId || null : null
    req.impersonatedBy = payload.impersonatedBy || null

    next()
  } catch (err) {
    next(err)
  }
}

export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      res.status(403)
      return next(new Error('Insufficient role privileges'))
    }
    return next()
  }
}

export function requirePermission(moduleName, action = 'view') {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401)
      return next(new Error('Authentication required'))
    }

    if (req.user.role === ROLES.SUPER_ADMIN) {
      return next()
    }

    const modPerm = req.permissions?.modules?.[moduleName]
    if (!modPerm || !modPerm[action]) {
      res.status(403)
      return next(new Error(`Missing ${action} permission for ${moduleName}`))
    }

    return next()
  }
}

/**
 * Ensures tenant-scoped routes always have a valid companyId filter
 * (and branchId filter when the user's role is branch-scoped).
 */
export function enforceTenantScope(req, res, next) {
  if (!req.user) {
    res.status(401)
    return next(new Error('Authentication required'))
  }

  if (req.user.role === ROLES.SUPER_ADMIN) {
    const queryCompanyId = req.query.companyId || req.body?.companyId || null
    req.tenantFilter = queryCompanyId ? { companyId: queryCompanyId } : {}
    return next()
  }

  if (!req.tenantCompanyId) {
    res.status(403)
    return next(new Error('Company scope is required'))
  }

  req.tenantFilter = { companyId: req.tenantCompanyId }
  if (req.permissions?.branchLevelOnly) {
    if (!req.tenantBranchId) {
      res.status(403)
      return next(new Error('Branch assignment required for branch-level role'))
    }
    req.tenantFilter.branchId = req.tenantBranchId
  }

  return next()
}
