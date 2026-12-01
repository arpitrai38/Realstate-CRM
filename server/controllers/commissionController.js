import Booking from '../models/Booking.js'
import Commission from '../models/Commission.js'
import EmployeeProfile from '../models/EmployeeProfile.js'
import { logAudit } from '../utils/auditLogger.js'

export async function getCommissionSummary(req, res, next) {
  try {
    const scope = { ...(req.tenantFilter || {}) }
    const [pendingAgg, approvedAgg, paidAgg, leaderboard, closedBookings] = await Promise.all([
      Commission.aggregate([
        { $match: { ...scope, status: 'Pending Approval' } },
        { $group: { _id: null, total: { $sum: '$totalPayout' }, count: { $sum: 1 } } },
      ]),
      Commission.aggregate([
        { $match: { ...scope, status: 'Approved' } },
        { $group: { _id: null, total: { $sum: '$totalPayout' }, count: { $sum: 1 } } },
      ]),
      Commission.aggregate([
        { $match: { ...scope, status: 'Paid' } },
        { $group: { _id: null, total: { $sum: '$totalPayout' }, count: { $sum: 1 } } },
      ]),
      EmployeeProfile.find({ companyId: req.tenantCompanyId })
        .populate('userId', 'name email role')
        .sort({ achievedSales: -1 })
        .limit(10),
      Booking.aggregate([
        { $match: { ...scope, status: { $in: ['Confirmed', 'Closed'] } } },
        { $group: { _id: null, totalSales: { $sum: '$finalPayableAmount' }, deals: { $sum: 1 } } },
      ]),
    ])

    const totalSales = closedBookings[0]?.totalSales || 0
    const dealsCount = closedBookings[0]?.deals || 0
    const avgDeal = dealsCount > 0 ? Math.round(totalSales / dealsCount) : 0

    res.json({
      pendingAmount: pendingAgg[0]?.total || 0,
      approvedUnpaidAmount: approvedAgg[0]?.total || 0,
      paidAmount: paidAgg[0]?.total || 0,
      totalSales,
      dealsCount,
      forecastNextMonth: Math.round(totalSales * 1.12 || avgDeal * 2),
      leaderboard,
    })
  } catch (err) {
    next(err)
  }
}

export async function listCommissions(req, res, next) {
  try {
    const filter = { ...(req.tenantFilter || {}) }
    if (req.query.status) filter.status = req.query.status
    if (req.query.salesExecutiveId) filter.salesExecutiveId = req.query.salesExecutiveId

    const items = await Commission.find(filter)
      .populate('bookingId', 'bookingCode finalPayableAmount status')
      .populate('propertyId', 'title propertyCode')
      .populate('salesExecutiveId', 'name email role')
      .sort({ createdAt: -1 })

    res.json(items)
  } catch (err) {
    next(err)
  }
}

export async function calculateCommission(req, res, next) {
  try {
    const companyId = req.tenantCompanyId || req.body.companyId
    const {
      bookingId,
      ruleType = 'percentage',
      ratePercent,
      fixedAmount = 0,
      incentiveAmount = 0,
      notes = '',
    } = req.body

    if (!bookingId) {
      res.status(400)
      throw new Error('Booking ID is required')
    }

    const booking = await Booking.findOne({ _id: bookingId, companyId })
    if (!booking) {
      res.status(404)
      throw new Error('Booking not found')
    }

    const existing = await Commission.findOne({ bookingId: booking._id })
    if (existing) {
      res.status(409)
      throw new Error('Commission already calculated for this booking')
    }

    const empProfile = await EmployeeProfile.findOne({
      companyId,
      userId: booking.salesExecutiveId,
    })

    const effectiveRate =
      ratePercent !== undefined ? Number(ratePercent) : Number(empProfile?.commissionRate ?? 2)
    const dealAmount = booking.finalPayableAmount || 0

    const commissionAmount =
      ruleType === 'fixed'
        ? Number(fixedAmount) || 0
        : Math.round(((dealAmount * effectiveRate) / 100) * 100) / 100

    const incentive = Number(incentiveAmount) || 0
    const totalPayout = Math.round((commissionAmount + incentive) * 100) / 100

    const commission = await Commission.create({
      companyId,
      branchId: booking.branchId || null,
      bookingId: booking._id,
      propertyId: booking.propertyId,
      salesExecutiveId: booking.salesExecutiveId,
      ruleType,
      ratePercent: ruleType === 'percentage' ? effectiveRate : 0,
      fixedAmount: ruleType === 'fixed' ? Number(fixedAmount) || 0 : 0,
      dealAmount,
      commissionAmount,
      incentiveAmount: incentive,
      totalPayout,
      notes,
    })

    const populated = await Commission.findById(commission._id)
      .populate('bookingId', 'bookingCode finalPayableAmount')
      .populate('propertyId', 'title propertyCode')
      .populate('salesExecutiveId', 'name email role')

    res.status(201).json(populated)
  } catch (err) {
    next(err)
  }
}

export async function approveCommission(req, res, next) {
  try {
    const commission = await Commission.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!commission) {
      res.status(404)
      throw new Error('Commission record not found')
    }

    commission.status = 'Approved'
    commission.approvedBy = req.user._id
    commission.approvedAt = new Date()
    await commission.save()

    await logAudit({
      companyId: commission.companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'COMMISSION_APPROVED',
      module: 'commissions',
      targetId: commission._id,
      details: { totalPayout: commission.totalPayout },
      ipAddress: req.ip,
    })

    res.json(commission)
  } catch (err) {
    next(err)
  }
}

export async function markCommissionPaid(req, res, next) {
  try {
    const commission = await Commission.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!commission) {
      res.status(404)
      throw new Error('Commission record not found')
    }

    commission.status = 'Paid'
    commission.paidAt = new Date()
    commission.payoutReference = req.body?.payoutReference || `PAYOUT-${Date.now().toString().slice(-6)}`
    await commission.save()

    res.json(commission)
  } catch (err) {
    next(err)
  }
}
