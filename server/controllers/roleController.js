import { DEFAULT_ROLE_PERMISSIONS, MODULES, ROLE_LABELS, ROLES } from '../config/roles.js'
import Role from '../models/Role.js'
import { logAudit } from '../utils/auditLogger.js'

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

    const role = await Role.create({
      companyId: req.tenantCompanyId,
      name: name.trim(),
      description,
      baseRole,
      financialAccess: Boolean(financialAccess),
      branchLevelOnly: Boolean(branchLevelOnly),
      modules,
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

    res.json({ message: 'Custom role deleted', id: role._id })
  } catch (err) {
    next(err)
  }
}
