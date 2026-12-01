import { ROLES } from '../config/roles.js'
import Branch from '../models/Branch.js'
import Company from '../models/Company.js'
import EmployeeProfile from '../models/EmployeeProfile.js'
import Lead from '../models/Lead.js'
import Property from '../models/Property.js'
import User from '../models/User.js'
import { geocodeAddress } from '../services/geoService.js'
import { logAudit } from '../utils/auditLogger.js'

function buildBranchScope(req) {
  const filter = {}
  if (req.tenantCompanyId) {
    filter.companyId = req.tenantCompanyId
  }
  if (req.permissions?.branchLevelOnly && req.user.branchId) {
    filter._id = req.user.branchId
  }
  return filter
}

export async function listBranches(req, res, next) {
  try {
    const filter = buildBranchScope(req)
    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === 'true'
    }

    const branches = await Branch.find(filter)
      .populate('managerId', 'name email phone role')
      .sort({ createdAt: -1 })

    res.json(branches)
  } catch (err) {
    next(err)
  }
}

export async function getBranchDetails(req, res, next) {
  try {
    const filter = { _id: req.params.id, ...buildBranchScope(req) }
    const branch = await Branch.findOne(filter).populate('managerId', 'name email phone role')
    if (!branch) {
      res.status(404)
      throw new Error('Branch not found')
    }

    const [employeesCount, propertiesCount, leadsCount, activeLeadsCount] = await Promise.all([
      EmployeeProfile.countDocuments({ companyId: branch.companyId, branchId: branch._id }),
      Property.countDocuments({ companyId: branch.companyId, branchId: branch._id }),
      Lead.countDocuments({ companyId: branch.companyId, branchId: branch._id }),
      Lead.countDocuments({
        companyId: branch.companyId,
        branchId: branch._id,
        status: { $nin: ['Closed Won', 'Closed Lost'] },
      }),
    ])

    res.json({
      branch,
      performance: {
        employeesCount,
        propertiesCount,
        leadsCount,
        activeLeadsCount,
        capacityUsedPercent: Math.min(
          100,
          Math.round((activeLeadsCount / Math.max(1, branch.maxLeadCapacity)) * 100),
        ),
      },
    })
  } catch (err) {
    next(err)
  }
}

export async function createBranch(req, res, next) {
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

    const currentBranchCount = await Branch.countDocuments({ companyId })
    if (currentBranchCount >= (company.usageLimits?.maxBranches || 3)) {
      res.status(403)
      throw new Error('Branch usage limit reached for your current subscription plan')
    }

    if (req.body.managerId) {
      const manager = await User.findOne({ _id: req.body.managerId, companyId })
      if (!manager) {
        res.status(400)
        throw new Error('Selected manager does not belong to this company')
      }
    }

    const branchPayload = {
      ...req.body,
      companyId,
    }

    if (branchPayload.latitude == null || branchPayload.longitude == null) {
      const geo = await geocodeAddress({
        address: branchPayload.address,
        city: branchPayload.city,
        state: branchPayload.state,
        pinCode: branchPayload.pinCode,
      })
      if (geo) {
        branchPayload.latitude = geo.latitude
        branchPayload.longitude = geo.longitude
      }
    }

    const branch = await Branch.create(branchPayload)

    if (branch.managerId) {
      await User.findByIdAndUpdate(branch.managerId, { branchId: branch._id })
      await EmployeeProfile.findOneAndUpdate(
        { userId: branch.managerId, companyId },
        { branchId: branch._id },
      )
    }

    await logAudit({
      companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'BRANCH_CREATED',
      module: 'branches',
      targetId: branch._id,
      details: { name: branch.name, city: branch.city, pinCode: branch.pinCode },
      ipAddress: req.ip,
    })

    const populated = await Branch.findById(branch._id).populate('managerId', 'name email phone role')
    res.status(201).json(populated)
  } catch (err) {
    next(err)
  }
}

export async function updateBranch(req, res, next) {
  try {
    const filter = { _id: req.params.id, ...buildBranchScope(req) }
    const payload = { ...req.body }
    delete payload.companyId

    if (payload.managerId) {
      const manager = await User.findOne({
        _id: payload.managerId,
        companyId: req.tenantCompanyId || undefined,
      })
      if (!manager) {
        res.status(400)
        throw new Error('Selected manager does not belong to this company')
      }
    }

    const branch = await Branch.findOneAndUpdate(filter, payload, {
      new: true,
      runValidators: true,
    }).populate('managerId', 'name email phone role')

    if (!branch) {
      res.status(404)
      throw new Error('Branch not found')
    }

    if (payload.managerId) {
      await User.findByIdAndUpdate(payload.managerId, { branchId: branch._id })
      await EmployeeProfile.findOneAndUpdate(
        { userId: payload.managerId, companyId: branch.companyId },
        { branchId: branch._id },
      )
    }

    await logAudit({
      companyId: branch.companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'BRANCH_UPDATED',
      module: 'branches',
      targetId: branch._id,
      details: { name: branch.name },
      ipAddress: req.ip,
    })

    res.json(branch)
  } catch (err) {
    next(err)
  }
}

export async function toggleBranchStatus(req, res, next) {
  try {
    const filter = { _id: req.params.id }
    if (req.tenantCompanyId) filter.companyId = req.tenantCompanyId

    const branch = await Branch.findOne(filter)
    if (!branch) {
      res.status(404)
      throw new Error('Branch not found')
    }

    branch.isActive =
      req.body.isActive !== undefined ? Boolean(req.body.isActive) : !branch.isActive
    await branch.save()

    await logAudit({
      companyId: branch.companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: branch.isActive ? 'BRANCH_ACTIVATED' : 'BRANCH_DEACTIVATED',
      module: 'branches',
      targetId: branch._id,
      ipAddress: req.ip,
    })

    res.json(branch)
  } catch (err) {
    next(err)
  }
}

export async function deleteBranch(req, res, next) {
  try {
    if (req.user.role === ROLES.BRANCH_MANAGER) {
      res.status(403)
      throw new Error('Branch managers cannot delete branches')
    }

    const filter = { _id: req.params.id }
    if (req.tenantCompanyId) filter.companyId = req.tenantCompanyId

    const branch = await Branch.findOneAndDelete(filter)
    if (!branch) {
      res.status(404)
      throw new Error('Branch not found')
    }

    await Promise.all([
      User.updateMany({ companyId: branch.companyId, branchId: branch._id }, { branchId: null }),
      EmployeeProfile.updateMany(
        { companyId: branch.companyId, branchId: branch._id },
        { branchId: null },
      ),
    ])

    await logAudit({
      companyId: branch.companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'BRANCH_DELETED',
      module: 'branches',
      targetId: branch._id,
      details: { name: branch.name },
      ipAddress: req.ip,
    })

    res.json({ message: 'Branch deleted', id: branch._id })
  } catch (err) {
    next(err)
  }
}
