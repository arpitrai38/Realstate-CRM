import { ROLES } from '../config/roles.js'
import Booking from '../models/Booking.js'
import Branch from '../models/Branch.js'
import Campaign from '../models/Campaign.js'
import Commission from '../models/Commission.js'
import Customer from '../models/Customer.js'
import Expense from '../models/Expense.js'
import FollowUpTask from '../models/FollowUpTask.js'
import Lead from '../models/Lead.js'
import Payment from '../models/Payment.js'
import Property from '../models/Property.js'
import SiteVisit from '../models/SiteVisit.js'
import { getLastMonthsBuckets } from '../utils/dateBuckets.js'

function buildDateFilter(startDate, endDate, field = 'createdAt') {
  if (!startDate && !endDate) return {}
  const range = {}
  if (startDate) range.$gte = new Date(startDate)
  if (endDate) {
    const end = new Date(endDate)
    end.setHours(23, 59, 59, 999)
    range.$lte = end
  }
  return { [field]: range }
}

function escapeCsv(val) {
  const str = String(val ?? '')
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export async function getRoleDashboard(req, res, next) {
  try {
    const role = req.user.role
    if (role === ROLES.SUPER_ADMIN) {
      return res.json({ role, mode: 'super_admin' })
    }

    const scope = { ...(req.tenantFilter || {}) }
    if (role === ROLES.CUSTOMER) {
      const customer = await Customer.findOne({ companyId: req.tenantCompanyId, userId: req.user._id })
      const [availableProperties, myVisits, myBookings, myPayments] = await Promise.all([
        Property.countDocuments({ companyId: req.tenantCompanyId, status: 'Available' }),
        customer ? SiteVisit.countDocuments({ companyId: req.tenantCompanyId, customerId: customer._id }) : 0,
        customer ? Booking.countDocuments({ companyId: req.tenantCompanyId, customerId: customer._id }) : 0,
        customer
          ? Payment.aggregate([
              { $match: { companyId: req.tenantCompanyId, customerId: customer._id, status: 'Verified' } },
              { $group: { _id: null, total: { $sum: '$totalWithGst' } } },
            ])
          : [],
      ])

      return res.json({
        role,
        kpis: [
          { label: 'Available Properties', value: availableProperties },
          { label: 'Saved Favourites', value: customer?.favouriteProperties?.length || 0 },
          { label: 'My Site Visits', value: myVisits },
          { label: 'My Bookings', value: myBookings },
          { label: 'Verified Payments', value: myPayments[0]?.total || 0, isCurrency: true },
        ],
      })
    }

    const executiveScope =
      role === ROLES.SALES_EXECUTIVE ? { ...scope, assignedTo: req.user._id } : scope
    const { startDate, buckets } = getLastMonthsBuckets(6)

    const [
      totalProperties,
      availableProperties,
      totalLeads,
      hotLeads,
      openTasks,
      upcomingVisits,
      confirmedBookings,
      revenueAgg,
      expenseAgg,
      leadStagesAgg,
      leadSourcesAgg,
      propertyStatusAgg,
      branches,
      monthlyPaymentsAgg,
      monthlyBookingsAgg,
      monthlyLeadsAgg,
      cityPropertiesAgg,
    ] = await Promise.all([
      Property.countDocuments({ ...scope, status: { $ne: 'Archived' } }),
      Property.countDocuments({ ...scope, status: 'Available' }),
      Lead.countDocuments(executiveScope),
      Lead.countDocuments({ ...executiveScope, priority: 'Hot' }),
      FollowUpTask.countDocuments({
        ...scope,
        ...(role === ROLES.SALES_EXECUTIVE ? { assignedTo: req.user._id } : {}),
        status: { $in: ['Pending', 'In Progress'] },
      }),
      SiteVisit.countDocuments({
        ...scope,
        ...(role === ROLES.SALES_EXECUTIVE ? { salesExecutiveId: req.user._id } : {}),
        status: { $in: ['Scheduled', 'Confirmed', 'Rescheduled'] },
      }),
      Booking.countDocuments({
        ...scope,
        ...(role === ROLES.SALES_EXECUTIVE ? { salesExecutiveId: req.user._id } : {}),
        status: { $in: ['Confirmed', 'Closed'] },
      }),
      Payment.aggregate([
        { $match: { ...scope, status: 'Verified' } },
        { $group: { _id: null, total: { $sum: '$totalWithGst' } } },
      ]),
      Expense.aggregate([
        { $match: scope },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Lead.aggregate([
        { $match: executiveScope },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Lead.aggregate([
        { $match: executiveScope },
        { $group: { _id: '$source', count: { $sum: 1 } } },
      ]),
      Property.aggregate([
        { $match: { ...scope, status: { $ne: 'Archived' } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Branch.find({ companyId: req.tenantCompanyId, isActive: true })
        .select('name city currentActiveLeadCount maxLeadCapacity')
        .limit(8),
      Payment.aggregate([
        { $match: { ...scope, status: 'Verified', createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            revenue: { $sum: '$totalWithGst' },
          },
        },
      ]),
      Booking.aggregate([
        { $match: { ...scope, createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
            value: { $sum: '$finalPayableAmount' },
          },
        },
      ]),
      Lead.aggregate([
        { $match: { ...executiveScope, createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
      ]),
      Property.aggregate([
        { $match: { ...scope, status: { $ne: 'Archived' }, city: { $nin: ['', null] } } },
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

    const payMonthMap = new Map(monthlyPaymentsAgg.map((r) => [r._id, r.revenue]))
    const bookMonthMap = new Map(monthlyBookingsAgg.map((r) => [r._id, r]))
    const leadMonthMap = new Map(monthlyLeadsAgg.map((r) => [r._id, r.count]))

    const monthlyAnalytics = buckets.map((b) => {
      const bStats = bookMonthMap.get(b.key)
      return {
        label: b.label,
        revenue: payMonthMap.get(b.key) || 0,
        bookings: bStats?.count || 0,
        bookingValue: bStats?.value || 0,
        leads: leadMonthMap.get(b.key) || 0,
      }
    })

    const cityStats = cityPropertiesAgg.map((c) => ({
      city: c._id,
      propertiesCount: c.count,
      revenue: c.value || 0,
    }))

    const verifiedRevenue = revenueAgg[0]?.total || 0
    const totalExpenses = expenseAgg[0]?.total || 0

    let kpis = []
    if (role === ROLES.ACCOUNTANT) {
      kpis = [
        { label: 'Verified Revenue', value: verifiedRevenue, isCurrency: true },
        { label: 'Total Expenses', value: totalExpenses, isCurrency: true },
        { label: 'Net Revenue', value: verifiedRevenue - totalExpenses, isCurrency: true },
        { label: 'Confirmed Deals', value: confirmedBookings },
      ]
    } else if (role === ROLES.SALES_EXECUTIVE) {
      kpis = [
        { label: 'My Leads', value: totalLeads },
        { label: 'Hot Leads', value: hotLeads },
        { label: 'Open Follow-ups', value: openTasks },
        { label: 'Upcoming Visits', value: upcomingVisits },
        { label: 'My Closed / Confirmed', value: confirmedBookings },
      ]
    } else {
      kpis = [
        { label: 'Total Properties', value: totalProperties },
        { label: 'Available Units', value: availableProperties },
        { label: 'Total Leads', value: totalLeads },
        { label: 'Hot Leads', value: hotLeads },
        { label: 'Confirmed / Closed Deals', value: confirmedBookings },
        { label: 'Verified Revenue', value: verifiedRevenue, isCurrency: true },
      ]
    }

    return res.json({
      role,
      kpis,
      charts: {
        leadStages: leadStagesAgg.map((i) => ({ label: i._id, count: i.count })),
        leadSources: leadSourcesAgg.map((i) => ({ label: i._id, count: i.count })),
        propertyStatuses: propertyStatusAgg.map((i) => ({ label: i._id, count: i.count })),
        branchCapacity: branches,
        monthlyAnalytics,
        cityStats,
      },
    })
  } catch (err) {
    return next(err)
  }
}

export async function getAnalyticsReport(req, res, next) {
  try {
    const scope = { ...(req.tenantFilter || {}) }
    if (req.query.branchId && !scope.branchId) scope.branchId = req.query.branchId

    const dateFilter = buildDateFilter(req.query.startDate, req.query.endDate)
    const scopedWithDate = { ...scope, ...dateFilter }

    const [
      propertiesByStatus,
      leadsByStage,
      leadsBySource,
      visitsCount,
      bookingsAgg,
      paymentsAgg,
      expensesAgg,
      commissionsAgg,
      campaignsAgg,
    ] = await Promise.all([
      Property.aggregate([
        { $match: { ...scope, status: { $ne: 'Archived' }, ...dateFilter } },
        { $group: { _id: '$status', count: { $sum: 1 }, totalValue: { $sum: '$price' } } },
      ]),
      Lead.aggregate([
        { $match: scopedWithDate },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Lead.aggregate([
        { $match: scopedWithDate },
        { $group: { _id: '$source', count: { $sum: 1 } } },
      ]),
      SiteVisit.countDocuments(scopedWithDate),
      Booking.aggregate([
        { $match: scopedWithDate },
        { $group: { _id: '$status', count: { $sum: 1 }, value: { $sum: '$finalPayableAmount' } } },
      ]),
      Payment.aggregate([
        { $match: scopedWithDate },
        { $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$totalWithGst' } } },
      ]),
      Expense.aggregate([
        { $match: scopedWithDate },
        { $group: { _id: '$category', total: { $sum: '$amount' } } },
      ]),
      Commission.aggregate([
        { $match: scopedWithDate },
        { $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$totalPayout' } } },
      ]),
      Campaign.aggregate([
        { $match: scopedWithDate },
        {
          $group: {
            _id: null,
            budget: { $sum: '$budget' },
            spent: { $sum: '$spent' },
            leads: { $sum: '$leadsGenerated' },
            revenue: { $sum: '$revenueAttributed' },
          },
        },
      ]),
    ])

    res.json({
      inventory: propertiesByStatus,
      leads: { byStage: leadsByStage, bySource: leadsBySource },
      siteVisitsCount: visitsCount,
      bookings: bookingsAgg,
      payments: paymentsAgg,
      expenses: expensesAgg,
      commissions: commissionsAgg,
      marketing: campaignsAgg[0] || { budget: 0, spent: 0, leads: 0, revenue: 0 },
    })
  } catch (err) {
    next(err)
  }
}

export async function exportReportCsv(req, res, next) {
  try {
    const type = req.query.type || 'leads'
    const scope = { ...(req.tenantFilter || {}) }
    let headers = []
    let rows = []

    if (type === 'properties') {
      const items = await Property.find({ ...scope, status: { $ne: 'Archived' } }).lean()
      headers = ['Code', 'Title', 'Category', 'Type', 'Transaction', 'Status', 'Price', 'Location', 'City']
      rows = items.map((p) => [
        p.propertyCode,
        p.title,
        p.category,
        p.propertyType,
        p.transactionType,
        p.status,
        p.price,
        p.location,
        p.city,
      ])
    } else if (type === 'bookings') {
      const items = await Booking.find(scope)
        .populate('customerId', 'name phone')
        .populate('propertyId', 'title propertyCode')
        .lean()
      headers = ['Booking Code', 'Customer', 'Property', 'Negotiated Price', 'Discount', 'Token', 'Payable', 'Status']
      rows = items.map((b) => [
        b.bookingCode,
        b.customerId?.name || '',
        b.propertyId?.title || '',
        b.negotiatedPrice,
        b.discountAmount,
        b.tokenAmount,
        b.finalPayableAmount,
        b.status,
      ])
    } else if (type === 'payments') {
      const items = await Payment.find(scope).populate('customerId', 'name').lean()
      headers = ['Payment Code', 'Customer', 'Type', 'Method', 'Amount', 'GST', 'Total', 'Status']
      rows = items.map((p) => [
        p.paymentCode,
        p.customerId?.name || '',
        p.paymentType,
        p.paymentMethod,
        p.amount,
        p.gstAmount,
        p.totalWithGst,
        p.status,
      ])
    } else if (type === 'commissions') {
      const items = await Commission.find(scope)
        .populate('salesExecutiveId', 'name')
        .populate('bookingId', 'bookingCode')
        .lean()
      headers = ['Booking', 'Executive', 'Rule', 'Deal Amount', 'Commission', 'Incentive', 'Total Payout', 'Status']
      rows = items.map((c) => [
        c.bookingId?.bookingCode || '',
        c.salesExecutiveId?.name || '',
        c.ruleType,
        c.dealAmount,
        c.commissionAmount,
        c.incentiveAmount,
        c.totalPayout,
        c.status,
      ])
    } else {
      const items = await Lead.find(scope).lean()
      headers = ['Lead Code', 'Name', 'Phone', 'Email', 'Source', 'Priority', 'Score', 'Stage', 'Budget', 'Location']
      rows = items.map((l) => [
        l.leadCode,
        l.name,
        l.phone,
        l.email,
        l.source,
        l.priority,
        l.score,
        l.status,
        l.budget,
        l.preferredLocation || l.preferredCity,
      ])
    }

    const csvBody = [
      headers.map(escapeCsv).join(','),
      ...rows.map((r) => r.map(escapeCsv).join(',')),
    ].join('\n')

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="estateflow-${type}-report.csv"`)
    res.send(`\uFEFF${csvBody}`)
  } catch (err) {
    next(err)
  }
}
