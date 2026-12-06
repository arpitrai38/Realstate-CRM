import { DEFAULT_ROLE_PERMISSIONS, MODULES, ROLE_LABELS, ROLES } from '../config/roles.js'
import Role from '../models/Role.js'
import User from '../models/User.js'
import { logAudit } from '../utils/auditLogger.js'

function sanitizeModules(modulesInput = {}) {
  const sanitized = {}
  for (const mod of MODULES) {
    const perm = modulesInput?.[mod] || {}
    sanitized[mod] = {
      view: Boolean(perm.view),
      create: Boolean(perm.create),
      edit: Boolean(perm.edit),
      delete: Boolean(perm.delete),
      approve: Boolean(perm.approve),
      export: Boolean(perm.export),
    }
  }
  return sanitized
}

export function getBuiltInRoles(req, res) {
  const roles = Object.values(ROLES)
    .filter((roleKey) => roleKey !== ROLES.SUPER_ADMIN)
    .map((roleKey) => ({
      key: roleKey,
      label: ROLE_LABELS[roleKey],
      ...DEFAULT_ROLE_PERMISSIONS[roleKey],
    }))

  res.json({
    modules: MODULES,
    roles,
  })
}

export async function listCompanyRoles(req, res, next) {
  try {
    const filter = req.tenantCompanyId ? { companyId: req.tenantCompanyId } : {}
    const customRoles = await Role.find(filter).sort({ createdAt: -1 })
    res.json(customRoles)
  } catch (err) {
    next(err)
  }
}

export async function createCustomRole(req, res, next) {
  try {
    const { name, description = '', baseRole = ROLES.SALES_EXECUTIVE, financialAccess = false, branchLevelOnly = true, modules = {} } = req.body
    if (!name) {
      res.status(400)
      throw new Error('Role name is required')
    }

    if (!req.tenantCompanyId) {
      res.status(400)
      throw new Error('Company context is required to create custom roles')
    }

    const normalizedName = name.trim()
    const duplicate = await Role.exists({
      companyId: req.tenantCompanyId,
      name: normalizedName,
    })
    if (duplicate) {
      res.status(409)
      throw new Error('A custom role with this name already exists')
    }

    const baseTemplate = DEFAULT_ROLE_PERMISSIONS[baseRole]?.modules || {}
    const hasCustomModules = modules && Object.keys(modules).length > 0
    const role = await Role.create({
      companyId: req.tenantCompanyId,
      name: normalizedName,
      description,
      baseRole,
      financialAccess: Boolean(financialAccess),
      branchLevelOnly: Boolean(branchLevelOnly),
      modules: sanitizeModules(hasCustomModules ? modules : baseTemplate),
    })

    await logAudit({
      companyId: req.tenantCompanyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'CUSTOM_ROLE_CREATED',
      module: 'roles',
      targetId: role._id,
      details: { name: role.name, baseRole: role.baseRole },
      ipAddress: req.ip,
    })

    res.status(201).json(role)
  } catch (err) {
    next(err)
  }
}

export async function updateCustomRole(req, res, next) {
  try {
    const filter = { _id: req.params.id }
    if (req.tenantCompanyId) {
      filter.companyId = req.tenantCompanyId
    }

    const role = await Role.findOne(filter)
    if (!role) {
      res.status(404)
      throw new Error('Custom role not found')
    }

    const { name, description, baseRole, financialAccess, branchLevelOnly, modules, isActive } = req.body

    if (name !== undefined) {
      const normalizedName = name.trim()
      if (!normalizedName) {
        res.status(400)
        throw new Error('Role name is required')
      }
      const duplicate = await Role.exists({
        _id: { $ne: role._id },
        companyId: role.companyId,
        name: normalizedName,
      })
      if (duplicate) {
        res.status(409)
        throw new Error('Another custom role with this name already exists')
      }
      role.name = normalizedName
    }

    if (description !== undefined) role.description = description
    if (baseRole !== undefined) role.baseRole = baseRole
    if (financialAccess !== undefined) role.financialAccess = Boolean(financialAccess)
    if (branchLevelOnly !== undefined) role.branchLevelOnly = Boolean(branchLevelOnly)
    if (isActive !== undefined) role.isActive = Boolean(isActive)
    if (modules !== undefined) {
      role.modules = sanitizeModules(modules)
    }

    await role.save()

    await logAudit({
      companyId: role.companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'CUSTOM_ROLE_UPDATED',
      module: 'roles',
      targetId: role._id,
      details: { name: role.name, financialAccess: role.financialAccess, branchLevelOnly: role.branchLevelOnly },
      ipAddress: req.ip,
    })

    res.json(role)
  } catch (err) {
    next(err)
  }
}

export async function deleteCustomRole(req, res, next) {
  try {
    const filter = { _id: req.params.id }
    if (req.tenantCompanyId) {
      filter.companyId = req.tenantCompanyId
    }

    const role = await Role.findOneAndDelete(filter)
    if (!role) {
      res.status(404)
      throw new Error('Custom role not found')
    }

    await User.updateMany(
      { companyId: role.companyId, customRoleId: role._id },
      { $set: { customRoleId: null } },
    )

    res.json({ message: 'Custom role deleted', id: role._id })
  } catch (err) {
    next(err)
  }
}
