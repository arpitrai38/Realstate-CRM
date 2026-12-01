import { ROLES } from '../config/roles.js'
import AuditLog from '../models/AuditLog.js'
import Company from '../models/Company.js'
import Lead from '../models/Lead.js'
import PlatformSetting from '../models/PlatformSetting.js'
import Property from '../models/Property.js'
import SubscriptionTransaction from '../models/SubscriptionTransaction.js'
import SupportTicket from '../models/SupportTicket.js'
import User from '../models/User.js'
import { logAudit } from '../utils/auditLogger.js'

const PLAN_PRICING = {
  free_trial: 0,
  basic: 1999,
  professional: 4999,
  enterprise: 9999,
}

export async function getSuperAdminOverview(req, res, next) {
  try {
    const sevenDaysFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    const [
      totalCompanies,
      pendingCompanies,
      approvedCompanies,
      suspendedCompanies,
      expiringSoonCompanies,
      totalUsers,
      totalProperties,
      totalLeads,
      openTicketsCount,
      recentLogs,
      activePlanCompanies,
      revenueAgg,
    ] = await Promise.all([
      Company.countDocuments(),
      Company.countDocuments({ status: 'pending' }),
      Company.countDocuments({ status: 'approved' }),
      Company.countDocuments({ status: 'suspended' }),
      Company.countDocuments({
        status: 'approved',
        subscriptionExpiresAt: { $ne: null, $lte: sevenDaysFromNow },
      }),
      User.countDocuments({ role: { $ne: ROLES.SUPER_ADMIN } }),
      Property.countDocuments(),
      Lead.countDocuments(),
      SupportTicket.countDocuments({ status: { $in: ['Open', 'In Progress'] } }),
      AuditLog.find().sort({ createdAt: -1 }).limit(10).populate('actorId', 'name email role'),
      Company.find({ status: 'approved' }).select('subscriptionPlan'),
      SubscriptionTransaction.aggregate([
        { $match: { status: 'Paid' } },
        { $group: { _id: null, totalRevenue: { $sum: '$finalAmount' } } },
      ]),
    ])

    const mrr = activePlanCompanies.reduce(
      (sum, comp) => sum + (PLAN_PRICING[comp.subscriptionPlan] || 0),
      0,
    )

    res.json({
      stats: {
        totalCompanies,
        pendingCompanies,
        approvedCompanies,
        suspendedCompanies,
        expiringSoonCompanies,
        totalUsers,
        totalProperties,
        totalLeads,
        openTicketsCount,
        totalRevenue: revenueAgg[0]?.totalRevenue || 0,
        mrr,
        arr: mrr * 12,
      },
      recentLogs,
    })
  } catch (err) {
    next(err)
  }
}

export async function listCompanies(req, res, next) {
  try {
    const filter = {}
    if (req.query.status) {
      filter.status = req.query.status
    }
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { city: { $regex: req.query.search, $options: 'i' } },
      ]
    }

    const companies = await Company.find(filter).sort({ createdAt: -1 })
    res.json(companies)
  } catch (err) {
    next(err)
  }
}

export async function getCompanyDetails(req, res, next) {
  try {
    const company = await Company.findById(req.params.id)
    if (!company) {
      res.status(404)
      throw new Error('Company not found')
    }

    const [usersCount, propertiesCount, leadsCount] = await Promise.all([
      User.countDocuments({ companyId: company._id }),
      Property.countDocuments({ companyId: company._id }),
      Lead.countDocuments({ companyId: company._id }),
    ])

    res.json({
      company,
      usage: {
        usersCount,
        propertiesCount,
        leadsCount,
      },
    })
  } catch (err) {
    next(err)
  }
}

export async function updateCompanyStatus(req, res, next) {
  try {
    const { status, reason = '' } = req.body
    const allowedStatuses = ['approved', 'rejected', 'suspended', 'pending']
    if (!allowedStatuses.includes(status)) {
      res.status(400)
      throw new Error(`Invalid status. Must be one of: ${allowedStatuses.join(', ')}`)
    }

    const company = await Company.findById(req.params.id)
    if (!company) {
      res.status(404)
      throw new Error('Company not found')
    }

    const previousStatus = company.status
    company.status = status
    company.statusReason = reason
    if (status === 'approved') {
      company.approvedBy = req.user._id
      company.approvedAt = new Date()
    }
    await company.save()

    await logAudit({
      companyId: company._id,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: `COMPANY_STATUS_${status.toUpperCase()}`,
      module: 'companies',
      targetId: company._id,
      details: { previousStatus, nextStatus: status, reason },
      ipAddress: req.ip,
    })

    res.json({
      message: `Company status updated to ${status}`,
      company,
    })
  } catch (err) {
    next(err)
  }
}

export async function listAllTransactions(req, res, next) {
  try {
    const transactions = await SubscriptionTransaction.find()
      .populate('companyId', 'name email city')
      .sort({ createdAt: -1 })
      .limit(100)
    res.json(transactions)
  } catch (err) {
    next(err)
  }
}

export async function listSupportTickets(req, res, next) {
  try {
    const filter = {}
    if (req.query.status) filter.status = req.query.status
    const tickets = await SupportTicket.find(filter)
      .populate('companyId', 'name email')
      .populate('raisedBy', 'name email role')
      .sort({ createdAt: -1 })
    res.json(tickets)
  } catch (err) {
    next(err)
  }
}

export async function updateSupportTicket(req, res, next) {
  try {
    const { status, resolutionNote = '' } = req.body
    const ticket = await SupportTicket.findByIdAndUpdate(
      req.params.id,
      {
        status,
        resolutionNote,
        resolvedBy: req.user._id,
      },
      { new: true },
    )
    if (!ticket) {
      res.status(404)
      throw new Error('Support ticket not found')
    }
    res.json(ticket)
  } catch (err) {
    next(err)
  }
}

export async function getGlobalSettings(req, res, next) {
  try {
    const settings = await PlatformSetting.findOneAndUpdate(
      { key: 'global' },
      { $setOnInsert: { key: 'global' } },
      { new: true, upsert: true },
    )
    res.json(settings)
  } catch (err) {
    next(err)
  }
}

export async function updateGlobalSettings(req, res, next) {
  try {
    const settings = await PlatformSetting.findOneAndUpdate(
      { key: 'global' },
      { ...req.body, key: 'global' },
      { new: true, upsert: true },
    )
    await logAudit({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'PLATFORM_SETTINGS_UPDATED',
      module: 'settings',
      ipAddress: req.ip,
    })
    res.json(settings)
  } catch (err) {
    next(err)
  }
}

export async function listAdminAuditLogs(req, res, next) {
  try {
    const logs = await AuditLog.find()
      .populate('actorId', 'name email role')
      .populate('companyId', 'name')
      .sort({ createdAt: -1 })
      .limit(100)
    res.json(logs)
  } catch (err) {
    next(err)
  }
}
