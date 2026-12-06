import { ROLES } from '../config/roles.js'
import AuditLog from '../models/AuditLog.js'
import Branch from '../models/Branch.js'
import Company from '../models/Company.js'
import EmployeeProfile from '../models/EmployeeProfile.js'
import Role from '../models/Role.js'
import User from '../models/User.js'
import { logAudit } from '../utils/auditLogger.js'
import { assertStrongPassword } from '../utils/passwordUtils.js'

const EMPLOYEE_ROLES = [
  ROLES.COMPANY_ADMIN,
  ROLES.BRANCH_MANAGER,
  ROLES.SALES_MANAGER,
  ROLES.SALES_EXECUTIVE,
  ROLES.ACCOUNTANT,
]

function formatEmployee(user, profile) {
  const customRoleObj =
    user.customRoleId && typeof user.customRoleId === 'object' && user.customRoleId.name
      ? user.customRoleId
      : null
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    customRoleId: customRoleObj ? customRoleObj._id : user.customRoleId || null,
    customRoleName: customRoleObj?.name || '',
    companyId: user.companyId,
    branchId: profile?.branchId || user.branchId || null,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    employeeCode: profile?.employeeCode || '',
    department: profile?.department || '',
    designation: profile?.designation || '',
    teamName: profile?.teamName || '',
    profilePhotoUrl: profile?.profilePhotoUrl || '',
    monthlyTarget: profile?.monthlyTarget || 0,
    achievedSales: profile?.achievedSales || 0,
    commissionRate: profile?.commissionRate ?? 0,
    joiningDate: profile?.joiningDate || user.createdAt,
  }
}

export async function listEmployees(req, res, next) {
  try {
    const userFilter = {
      role: { $in: EMPLOYEE_ROLES },
    }
    if (req.tenantCompanyId) {
      userFilter.companyId = req.tenantCompanyId
    }
    if (req.permissions?.branchLevelOnly && req.user.branchId) {
      userFilter.branchId = req.user.branchId
    } else if (req.query.branchId) {
      userFilter.branchId = req.query.branchId
    }

    if (req.query.role) {
      userFilter.role = req.query.role
    }
    if (req.query.isActive !== undefined) {
      userFilter.isActive = req.query.isActive === 'true'
    }

    const users = await User.find(userFilter)
      .populate('customRoleId', 'name baseRole')
      .sort({ createdAt: -1 })
    const userIds = users.map((u) => u._id)
    const profiles = await EmployeeProfile.find({ userId: { $in: userIds } }).populate(
      'branchId',
      'name city code',
    )
    const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]))

    let results = users.map((u) => formatEmployee(u, profileMap.get(u._id.toString())))

    if (req.query.department) {
      results = results.filter(
        (e) => e.department.toLowerCase() === req.query.department.toLowerCase(),
      )
    }

    if (req.query.search) {
      const q = req.query.search.toLowerCase()
      results = results.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.email.toLowerCase().includes(q) ||
          e.employeeCode.toLowerCase().includes(q),
      )
    }

    res.json(results)
  } catch (err) {
    next(err)
  }
}

export async function createEmployee(req, res, next) {
  try {
    const companyId = req.tenantCompanyId || req.body.companyId
    if (!companyId) {
      res.status(400)
      throw new Error('Company context is required')
    }

    const {
      name,
      email,
      phone = '',
      password,
      role = ROLES.SALES_EXECUTIVE,
      customRoleId = null,
      branchId = null,
      employeeCode,
      department = 'Sales',
      designation = 'Executive',
      teamName = '',
      monthlyTarget = 0,
      commissionRate = 2,
    } = req.body

    if (!name || !email || !password) {
      res.status(400)
      throw new Error('Name, email, and initial password are required')
    }

    assertStrongPassword(res, password, 'Initial password')

    if (!EMPLOYEE_ROLES.includes(role)) {
      res.status(400)
      throw new Error('Invalid employee role')
    }

    const company = await Company.findById(companyId)
    if (!company) {
      res.status(404)
      throw new Error('Company not found')
    }

    const currentEmployeeCount = await User.countDocuments({
      companyId,
      role: { $in: EMPLOYEE_ROLES },
    })
    if (currentEmployeeCount >= (company.usageLimits?.maxEmployees || 15)) {
      res.status(403)
      throw new Error('Employee limit reached for your subscription plan')
    }

    const normalizedEmail = email.toLowerCase().trim()
    if (await User.exists({ email: normalizedEmail })) {
      res.status(409)
      throw new Error('A user with this email already exists')
    }

    const scopedBranchId = req.permissions?.branchLevelOnly
      ? req.user.branchId
      : branchId || null

    if (scopedBranchId) {
      const validBranch = await Branch.exists({ _id: scopedBranchId, companyId })
      if (!validBranch) {
        res.status(400)
        throw new Error('Selected branch does not belong to this company')
      }
    }

    if (customRoleId) {
      const validCustomRole = await Role.exists({
        _id: customRoleId,
        companyId,
        isActive: true,
      })
      if (!validCustomRole) {
        res.status(400)
        throw new Error('Selected custom role does not belong to this company')
      }
    }

    const generatedCode =
      employeeCode?.trim().toUpperCase() || `EMP-${Date.now().toString().slice(-5)}`

    const passwordHash = await User.hashPassword(password)
    const user = await User.create({
      companyId,
      branchId: scopedBranchId,
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      passwordHash,
      role,
      customRoleId: customRoleId || null,
      isActive: true,
    })

    const profile = await EmployeeProfile.create({
      companyId,
      branchId: scopedBranchId,
      userId: user._id,
      employeeCode: generatedCode,
      department,
      designation,
      teamName,
      monthlyTarget: Number(monthlyTarget) || 0,
      commissionRate: Number(commissionRate) || 0,
    })

    await logAudit({
      companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'EMPLOYEE_CREATED',
      module: 'employees',
      targetId: user._id,
      details: { email: user.email, role: user.role, employeeCode: profile.employeeCode },
      ipAddress: req.ip,
    })

    res.status(201).json(formatEmployee(user, profile))
  } catch (err) {
    next(err)
  }
}

export async function updateEmployee(req, res, next) {
  try {
    const filter = { _id: req.params.id, role: { $in: EMPLOYEE_ROLES } }
    if (req.tenantCompanyId) filter.companyId = req.tenantCompanyId
    if (req.permissions?.branchLevelOnly && req.user.branchId) {
      filter.branchId = req.user.branchId
    }

    const user = await User.findOne(filter)
    if (!user) {
      res.status(404)
      throw new Error('Employee not found')
    }

    const {
      name,
      phone,
      role,
      customRoleId,
      branchId,
      department,
      designation,
      teamName,
      monthlyTarget,
      commissionRate,
    } = req.body

    if (name !== undefined) user.name = name.trim()
    if (phone !== undefined) user.phone = phone.trim()
    if (role !== undefined) {
      if (!EMPLOYEE_ROLES.includes(role)) {
        res.status(400)
        throw new Error('Invalid employee role')
      }
      user.role = role
    }
    if (customRoleId !== undefined) {
      if (customRoleId) {
        const validCustomRole = await Role.exists({
          _id: customRoleId,
          companyId: user.companyId,
          isActive: true,
        })
        if (!validCustomRole) {
          res.status(400)
          throw new Error('Selected custom role does not belong to this company')
        }
        user.customRoleId = customRoleId
      } else {
        user.customRoleId = null
      }
    }
    if (branchId !== undefined && !req.permissions?.branchLevelOnly) {
      if (branchId) {
        const validBranch = await Branch.exists({ _id: branchId, companyId: user.companyId })
        if (!validBranch) {
          res.status(400)
          throw new Error('Invalid branch for this company')
        }
      }
      user.branchId = branchId || null
    }
    await user.save()

    const profileUpdates = {}
    if (user.branchId !== undefined) profileUpdates.branchId = user.branchId
    if (department !== undefined) profileUpdates.department = department
    if (designation !== undefined) profileUpdates.designation = designation
    if (teamName !== undefined) profileUpdates.teamName = teamName
    if (monthlyTarget !== undefined) profileUpdates.monthlyTarget = Number(monthlyTarget) || 0
    if (commissionRate !== undefined) profileUpdates.commissionRate = Number(commissionRate) || 0

    const profile = await EmployeeProfile.findOneAndUpdate(
      { userId: user._id, companyId: user.companyId },
      profileUpdates,
      { new: true, upsert: true, setDefaultsOnInsert: true },
    ).populate('branchId', 'name city code')

    await logAudit({
      companyId: user.companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'EMPLOYEE_UPDATED',
      module: 'employees',
      targetId: user._id,
      ipAddress: req.ip,
    })

    res.json(formatEmployee(user, profile))
  } catch (err) {
    next(err)
  }
}

export async function toggleEmployeeStatus(req, res, next) {
  try {
    if (req.params.id === req.user._id.toString()) {
      res.status(400)
      throw new Error('You cannot deactivate your own account')
    }

    const filter = { _id: req.params.id, role: { $in: EMPLOYEE_ROLES } }
    if (req.tenantCompanyId) filter.companyId = req.tenantCompanyId

    const user = await User.findOne(filter)
    if (!user) {
      res.status(404)
      throw new Error('Employee not found')
    }

    user.isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !user.isActive
    await user.save()

    await logAudit({
      companyId: user.companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: user.isActive ? 'EMPLOYEE_ACTIVATED' : 'EMPLOYEE_DEACTIVATED',
      module: 'employees',
      targetId: user._id,
      ipAddress: req.ip,
    })

    res.json({ id: user._id, isActive: user.isActive })
  } catch (err) {
    next(err)
  }
}

export async function uploadEmployeePhoto(req, res, next) {
  try {
    if (!req.file) {
      res.status(400)
      throw new Error('Profile photo file is required')
    }

    const filter = { _id: req.params.id, role: { $in: EMPLOYEE_ROLES } }
    if (req.tenantCompanyId) filter.companyId = req.tenantCompanyId

    const user = await User.findOne(filter)
    if (!user) {
      res.status(404)
      throw new Error('Employee not found')
    }

    const profilePhotoUrl = `/uploads/avatars/${req.file.filename}`
    const profile = await EmployeeProfile.findOneAndUpdate(
      { userId: user._id, companyId: user.companyId },
      { profilePhotoUrl },
      { new: true },
    )

    res.json({ profilePhotoUrl, employee: formatEmployee(user, profile) })
  } catch (err) {
    next(err)
  }
}

export async function deleteEmployee(req, res, next) {
  try {
    if (req.params.id === req.user._id.toString()) {
      res.status(400)
      throw new Error('You cannot delete your own account')
    }

    const filter = { _id: req.params.id, role: { $in: EMPLOYEE_ROLES } }
    if (req.tenantCompanyId) filter.companyId = req.tenantCompanyId

    const user = await User.findOneAndDelete(filter)
    if (!user) {
      res.status(404)
      throw new Error('Employee not found')
    }

    await EmployeeProfile.deleteOne({ userId: user._id })
    await logAudit({
      companyId: user.companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'EMPLOYEE_DELETED',
      module: 'employees',
      targetId: user._id,
      details: { email: user.email },
      ipAddress: req.ip,
    })

    res.json({ message: 'Employee deleted', id: user._id })
  } catch (err) {
    next(err)
  }
}

export async function getEmployeeActivity(req, res, next) {
  try {
    const filter = { actorId: req.params.id }
    if (req.tenantCompanyId) filter.companyId = req.tenantCompanyId

    const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(25)
    res.json(logs)
  } catch (err) {
    next(err)
  }
}
