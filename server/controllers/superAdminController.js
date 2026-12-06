import { ROLES } from '../config/roles.js'
import AuditLog from '../models/AuditLog.js'
import Booking from '../models/Booking.js'
import Branch from '../models/Branch.js'
import Company from '../models/Company.js'
import Lead from '../models/Lead.js'
import PlatformSetting from '../models/PlatformSetting.js'
import Property from '../models/Property.js'
import SubscriptionTransaction from '../models/SubscriptionTransaction.js'
import SupportTicket from '../models/SupportTicket.js'
import User from '../models/User.js'
import { logAudit } from '../utils/auditLogger.js'
import { getLastMonthsBuckets } from '../utils/dateBuckets.js'
import { resolveEffectivePermissions } from '../utils/permissionUtils.js'
import { signAccessToken } from '../utils/tokenUtils.js'

const PLAN_PRICING = {
  free_trial: 0,
  basic: 1999,
  professional: 4999,
  enterprise: 9999,
}

export async function getSuperAdminOverview(req, res, next) {
  try {
    const sevenDaysFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    const { startDate, buckets } = getLastMonthsBuckets(6)
    const [
      totalCompanies,
      pendingCompanies,
      approvedCompanies,
      suspendedCompanies,
      rejectedCompanies,
      verifiedCompaniesCount,
      expiringSoonCompanies,
      totalUsers,
      totalBranches,
      totalProperties,
      totalLeads,
      totalBookings,
      openTicketsCount,
      openTickets,
      recentLogs,
      allCompanies,
      revenueAgg,
      userCountsByCompany,
      propertyCountsByCompany,
      leadCountsByCompany,
      bookingCountsByCompany,
      monthlyTxnAgg,
      monthlyCompAgg,
      monthlyLeadAgg,
      monthlyBookingAgg,
      propertyCitiesAgg,
    ] = await Promise.all([
      Company.countDocuments(),
      Company.countDocuments({ status: 'pending' }),
      Company.countDocuments({ status: 'approved' }),
      Company.countDocuments({ status: 'suspended' }),
      Company.countDocuments({ status: 'rejected' }),
      Company.countDocuments({ 'verification.isVerified': true }),
      Company.countDocuments({
        status: 'approved',
        subscriptionExpiresAt: { $ne: null, $lte: sevenDaysFromNow },
      }),
      User.countDocuments({ role: { $ne: ROLES.SUPER_ADMIN } }),
      Branch.countDocuments(),
      Property.countDocuments(),
      Lead.countDocuments(),
      Booking.countDocuments(),
      SupportTicket.countDocuments({ status: { $in: ['Open', 'In Progress'] } }),
      SupportTicket.find({ status: { $in: ['Open', 'In Progress'] } })
        .populate('companyId', 'name')
        .populate('raisedBy', 'name email')
        .sort({ createdAt: -1 })
        .limit(5),
      AuditLog.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('actorId', 'name email role')
        .populate('companyId', 'name'),
      Company.find().sort({ createdAt: -1 }).lean(),
      SubscriptionTransaction.aggregate([
        { $match: { status: 'Paid' } },
        { $group: { _id: null, totalRevenue: { $sum: '$finalAmount' } } },
      ]),
      User.aggregate([
        { $match: { companyId: { $ne: null } } },
        { $group: { _id: '$companyId', count: { $sum: 1 } } },
      ]),
      Property.aggregate([{ $group: { _id: '$companyId', count: { $sum: 1 } } }]),
      Lead.aggregate([{ $group: { _id: '$companyId', count: { $sum: 1 } } }]),
      Booking.aggregate([{ $group: { _id: '$companyId', count: { $sum: 1 } } }]),
      SubscriptionTransaction.aggregate([
        { $match: { status: 'Paid', createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            revenue: { $sum: '$finalAmount' },
          },
        },
      ]),
      Company.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
      ]),
      Lead.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
      ]),
      Booking.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
      ]),
      Property.aggregate([
        { $match: { city: { $nin: ['', null] } } },
        {
          $group: {
            _id: { $trim: { input: '$city' } },
            count: { $sum: 1 },
            value: { $sum: '$price' },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
    ])

    const txnMonthMap = new Map(monthlyTxnAgg.map((r) => [r._id, r.revenue]))
    const compMonthMap = new Map(monthlyCompAgg.map((r) => [r._id, r.count]))
    const leadMonthMap = new Map(monthlyLeadAgg.map((r) => [r._id, r.count]))
    const bookMonthMap = new Map(monthlyBookingAgg.map((r) => [r._id, r.count]))

    const monthlyAnalytics = buckets.map((b) => ({
      label: b.label,
      revenue: txnMonthMap.get(b.key) || 0,
      companies: compMonthMap.get(b.key) || 0,
      leads: leadMonthMap.get(b.key) || 0,
      bookings: bookMonthMap.get(b.key) || 0,
    }))

    const cityMap = new Map()
    for (const c of allCompanies) {
      const city = String(c.city || '').trim()
      if (!city) continue
      const prev = cityMap.get(city) || { city, companiesCount: 0, propertiesCount: 0, revenue: 0 }
      prev.companiesCount += 1
      prev.revenue += PLAN_PRICING[c.subscriptionPlan] || 0
      cityMap.set(city, prev)
    }
    for (const p of propertyCitiesAgg) {
      const city = String(p._id || '').trim()
      if (!city) continue
      const prev = cityMap.get(city) || { city, companiesCount: 0, propertiesCount: 0, revenue: 0 }
      prev.propertiesCount += p.count
      cityMap.set(city, prev)
    }
    const cityStats = [...cityMap.values()].sort(
      (a, b) => (b.companiesCount + b.propertiesCount) - (a.companiesCount + a.propertiesCount),
    )

    const approvedList = allCompanies.filter((c) => c.status === 'approved')
    const mrr = approvedList.reduce(
      (sum, comp) => sum + (PLAN_PRICING[comp.subscriptionPlan] || 0),
      0,
    )

    const planCounts = { free_trial: 0, basic: 0, professional: 0, enterprise: 0 }
    for (const comp of allCompanies) {
      if (planCounts[comp.subscriptionPlan] !== undefined) {
        planCounts[comp.subscriptionPlan] += 1
      }
    }
    const planDistribution = Object.entries(planCounts).map(([plan, count]) => ({
      plan,
      label: plan.replace('_', ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()),
      count,
      monthlyValue: count * (PLAN_PRICING[plan] || 0),
    }))

    const userMap = new Map(userCountsByCompany.map((r) => [r._id?.toString(), r.count]))
    const propMap = new Map(propertyCountsByCompany.map((r) => [r._id?.toString(), r.count]))
    const leadMap = new Map(leadCountsByCompany.map((r) => [r._id?.toString(), r.count]))
    const bookMap = new Map(bookingCountsByCompany.map((r) => [r._id?.toString(), r.count]))

    const topCompanies = allCompanies.slice(0, 8).map((c) => {
      const idStr = c._id.toString()
      return {
        _id: c._id,
        name: c.name,
        email: c.email,
        city: c.city,
        status: c.status,
        subscriptionPlan: c.subscriptionPlan,
        verification: c.verification,
        createdAt: c.createdAt,
        usage: {
          usersCount: userMap.get(idStr) || 0,
          propertiesCount: propMap.get(idStr) || 0,
          leadsCount: leadMap.get(idStr) || 0,
          bookingsCount: bookMap.get(idStr) || 0,
        },
      }
    })

    res.json({
      stats: {
        totalCompanies,
        pendingCompanies,
        approvedCompanies,
        suspendedCompanies,
        rejectedCompanies,
        verifiedCompaniesCount,
        expiringSoonCompanies,
        totalUsers,
        totalBranches,
        totalProperties,
        totalLeads,
        totalBookings,
        openTicketsCount,
        totalRevenue: revenueAgg[0]?.totalRevenue || 0,
        mrr,
        arr: mrr * 12,
      },
      monthlyAnalytics,
      cityStats,
      planDistribution,
      topCompanies,
      openTickets,
      recentLogs,
    })
  } catch (err) {
    next(err)
  }
}

export async function impersonateCompany(req, res, next) {
  try {
    const company = await Company.findById(req.params.id)
    if (!company) {
      res.status(404)
      throw new Error('Company not found')
    }

    if (company.status !== 'approved') {
      res.status(403)
      throw new Error(`Cannot access workspace while company is "${company.status}". Approve it first.`)
    }

    let targetUser = await User.findOne({
      companyId: company._id,
      role: ROLES.COMPANY_ADMIN,
      isActive: true,
    }).sort({ createdAt: 1 })

    if (!targetUser) {
      targetUser = await User.findOne({
        companyId: company._id,
        role: { $nin: [ROLES.SUPER_ADMIN, ROLES.CUSTOMER] },
        isActive: true,
      }).sort({ createdAt: 1 })
    }

    if (!targetUser) {
      res.status(404)
      throw new Error('No active company administrator or staff account found for this tenant')
    }

    const accessToken = signAccessToken(targetUser, {
      impersonatedBy: req.user._id.toString(),
    })
    const permissions = await resolveEffectivePermissions(targetUser)

    await logAudit({
      companyId: company._id,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'SUPER_ADMIN_IMPERSONATE',
      module: 'companies',
      targetId: company._id,
      details: {
        companyName: company.name,
        targetAdminId: targetUser._id,
        targetAdminEmail: targetUser.email,
      },
      ipAddress: req.ip,
    })

    res.json({
      accessToken,
      refreshToken: null,
      user: {
        id: targetUser._id,
        name: targetUser.name,
        email: targetUser.email,
        phone: targetUser.phone,
        role: targetUser.role,
        companyId: targetUser.companyId,
        branchId: targetUser.branchId,
        customRoleId: targetUser.customRoleId,
        isActive: targetUser.isActive,
        lastLoginAt: targetUser.lastLoginAt,
      },
      company: {
        id: company._id,
        name: company.name,
        status: company.status,
        subscriptionPlan: company.subscriptionPlan,
        settings: company.settings,
        verification: company.verification,
      },
      permissions,
      impersonatedBy: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
      },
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
