import { DEFAULT_ROLE_PERMISSIONS, MODULES } from '../config/roles.js'
import Role from '../models/Role.js'

/**
 * Resolves effective permissions for a user by merging built-in role defaults
 * with any assigned company custom role.
 */
export async function resolveEffectivePermissions(user) {
  const base = DEFAULT_ROLE_PERMISSIONS[user.role] || {
    financialAccess: false,
    branchLevelOnly: true,
    modules: {},
  }

  const effective = {
    financialAccess: base.financialAccess,
    branchLevelOnly: base.branchLevelOnly,
    modules: {},
  }

  for (const mod of MODULES) {
    effective.modules[mod] = { ...(base.modules[mod] || {}) }
  }

  if (user.customRoleId) {
    const customRole = await Role.findOne({
      _id: user.customRoleId,
      companyId: user.companyId,
      isActive: true,
    })

    if (customRole) {
      effective.financialAccess = customRole.financialAccess
      effective.branchLevelOnly = customRole.branchLevelOnly
      for (const mod of MODULES) {
        const modPerm = customRole.modules?.get(mod)
        if (modPerm) {
          effective.modules[mod] = {
            view: Boolean(modPerm.view),
            create: Boolean(modPerm.create),
            edit: Boolean(modPerm.edit),
            delete: Boolean(modPerm.delete),
            approve: Boolean(modPerm.approve),
            export: Boolean(modPerm.export),
          }
        }
      }
    }
  }

  return effective
}
