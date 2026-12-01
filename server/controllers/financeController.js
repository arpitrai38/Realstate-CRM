import Booking from '../models/Booking.js'
import Company from '../models/Company.js'
import Customer from '../models/Customer.js'
import Expense from '../models/Expense.js'
import Payment from '../models/Payment.js'
import { sendNotifications } from '../services/notificationService.js'
import { logAudit } from '../utils/auditLogger.js'

export async function getFinanceSummary(req, res, next) {
  try {
    const scope = { ...(req.tenantFilter || {}) }

    const [verifiedAgg, pendingAgg, expenseAgg, bookingsAgg] = await Promise.all([
      Payment.aggregate([
        { $match: { ...scope, status: 'Verified' } },
        { $group: { _id: null, total: { $sum: '$totalWithGst' }, tax: { $sum: '$gstAmount' } } },
      ]),
      Payment.aggregate([
        { $match: { ...scope, status: 'Pending' } },
        { $group: { _id: null, total: { $sum: '$totalWithGst' }, count: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        { $match: scope },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Booking.aggregate([
        { $match: { ...scope, status: { $in: ['Confirmed', 'Closed'] } } },
        { $group: { _id: null, totalPayable: { $sum: '$finalPayableAmount' } } },
      ]),
    ])

    const verifiedRevenue = verifiedAgg[0]?.total || 0
    const totalGstCollected = verifiedAgg[0]?.tax || 0
    const pendingPayments = pendingAgg[0]?.total || 0
    const pendingCount = pendingAgg[0]?.count || 0
    const totalExpenses = expenseAgg[0]?.total || 0
    const totalBookedValue = bookingsAgg[0]?.totalPayable || 0
    const outstandingBalance = Math.max(0, totalBookedValue - verifiedRevenue)

    res.json({
      verifiedRevenue,
      totalGstCollected,
      pendingPayments,
      pendingCount,
      totalExpenses,
      netRevenue: verifiedRevenue - totalExpenses,
      outstandingBalance,
    })
  } catch (err) {
    next(err)
  }
}

export async function listPayments(req, res, next) {
  try {
    const filter = { ...(req.tenantFilter || {}) }
    if (req.query.status) filter.status = req.query.status
    if (req.query.paymentType) filter.paymentType = req.query.paymentType
    if (req.query.paymentMethod) filter.paymentMethod = req.query.paymentMethod
    if (req.query.bookingId) filter.bookingId = req.query.bookingId
    if (req.query.customerId) filter.customerId = req.query.customerId

    const payments = await Payment.find(filter)
      .populate('bookingId', 'bookingCode finalPayableAmount status')
      .populate('customerId', 'name customerCode phone')
      .populate('propertyId', 'title propertyCode')
      .populate('verifiedBy', 'name role')
      .sort({ createdAt: -1 })

    res.json(payments)
  } catch (err) {
    next(err)
  }
}

export async function recordPayment(req, res, next) {
  try {
    const companyId = req.tenantCompanyId || req.body.companyId
    const {
      bookingId,
      paymentType = 'Installment',
      paymentMethod = 'UPI',
      amount,
      gstRate,
      dueDate,
      paidAt,
      referenceNumber = '',
      notes = '',
    } = req.body

    if (!bookingId || !amount) {
      res.status(400)
      throw new Error('Booking ID and payment amount are required')
    }

    const [booking, company] = await Promise.all([
      Booking.findOne({ _id: bookingId, companyId }),
      Company.findById(companyId),
    ])

    if (!booking) {
      res.status(404)
      throw new Error('Booking not found')
    }

    const numericAmount = Number(amount)
    const effectiveGstRate =
      gstRate !== undefined ? Number(gstRate) : Number(company?.settings?.gstRate || 0)
    const gstAmount = Math.round(((numericAmount * effectiveGstRate) / 100) * 100) / 100
    const totalWithGst = Math.round((numericAmount + gstAmount) * 100) / 100

    const payment = await Payment.create({
      companyId,
      branchId: booking.branchId || req.tenantBranchId || null,
      paymentCode: `PAY-${Date.now().toString().slice(-6)}`,
      bookingId: booking._id,
      customerId: booking.customerId,
      propertyId: booking.propertyId,
      paymentType,
      paymentMethod,
      amount: numericAmount,
      gstRate: effectiveGstRate,
      gstAmount,
      totalWithGst,
      dueDate: dueDate ? new Date(dueDate) : new Date(),
      paidAt: paidAt ? new Date(paidAt) : new Date(),
      referenceNumber,
      notes,
    })

    const populated = await Payment.findById(payment._id)
      .populate('bookingId', 'bookingCode finalPayableAmount')
      .populate('customerId', 'name customerCode phone')
      .populate('propertyId', 'title propertyCode')

    res.status(201).json(populated)
  } catch (err) {
    next(err)
  }
}

export async function verifyPayment(req, res, next) {
  try {
    const { status = 'Verified' } = req.body
    if (!['Verified', 'Rejected', 'Refunded'].includes(status)) {
      res.status(400)
      throw new Error('Status must be Verified, Rejected, or Refunded')
    }

    const payment = await Payment.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!payment) {
      res.status(404)
      throw new Error('Payment not found')
    }

    payment.status = status
    payment.verifiedBy = req.user._id
    payment.verifiedAt = new Date()
    if (status === 'Verified') {
      payment.receiptNumber = payment.receiptNumber || `PR-${Date.now().toString().slice(-6)}`
      payment.invoiceNumber = payment.invoiceNumber || `INV-${Date.now().toString().slice(-6)}`
    }
    await payment.save()

    await logAudit({
      companyId: payment.companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: `PAYMENT_${status.toUpperCase()}`,
      module: 'payments',
      targetId: payment._id,
      details: { paymentCode: payment.paymentCode, totalWithGst: payment.totalWithGst },
      ipAddress: req.ip,
    })

    if (status === 'Verified') {
      const booking = await Booking.findById(payment.bookingId)
      if (booking?.salesExecutiveId) {
        await sendNotifications({
          companyId: payment.companyId,
          branchId: payment.branchId,
          recipientIds: [booking.salesExecutiveId],
          type: 'payment_confirmation',
          title: `Payment Verified: ${payment.paymentCode}`,
          message: `Payment of ₹${payment.totalWithGst.toLocaleString('en-IN')} verified for booking ${booking.bookingCode}.`,
          metadata: { paymentId: payment._id, bookingId: booking._id },
        })
      }
    }

    res.json(payment)
  } catch (err) {
    next(err)
  }
}

export async function getPaymentInvoice(req, res, next) {
  try {
    const payment = await Payment.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
      .populate('bookingId', 'bookingCode finalPayableAmount')
      .populate('customerId', 'name customerCode phone email address city')
      .populate('propertyId', 'title propertyCode location city')

    if (!payment) {
      res.status(404)
      throw new Error('Payment not found')
    }

    const company = await Company.findById(payment.companyId).select(
      'name email phone address city state pinCode gstNumber settings',
    )

    res.json({
      invoiceNumber: payment.invoiceNumber || payment.paymentCode,
      receiptNumber: payment.receiptNumber || payment.paymentCode,
      company,
      payment,
      cgstAmount: Math.round((payment.gstAmount / 2) * 100) / 100,
      sgstAmount: Math.round((payment.gstAmount / 2) * 100) / 100,
      generatedAt: new Date().toISOString(),
    })
  } catch (err) {
    next(err)
  }
}

export async function getCustomerLedger(req, res, next) {
  try {
    const customer = await Customer.findOne({
      _id: req.params.customerId,
      ...(req.tenantFilter || {}),
    })
    if (!customer) {
      res.status(404)
      throw new Error('Customer not found')
    }

    const [bookings, payments] = await Promise.all([
      Booking.find({
        companyId: customer.companyId,
        customerId: customer._id,
        status: { $ne: 'Cancelled' },
      }).populate('propertyId', 'title propertyCode'),
      Payment.find({
        companyId: customer.companyId,
        customerId: customer._id,
      })
        .populate('bookingId', 'bookingCode')
        .sort({ createdAt: -1 }),
    ])

    const totalContractValue = bookings.reduce((sum, b) => sum + (b.finalPayableAmount || 0), 0)
    const totalVerifiedPaid = payments
      .filter((p) => p.status === 'Verified')
      .reduce((sum, p) => sum + (p.amount || 0), 0)
    const totalPending = payments
      .filter((p) => p.status === 'Pending')
      .reduce((sum, p) => sum + (p.amount || 0), 0)

    res.json({
      customer,
      summary: {
        totalContractValue,
        totalVerifiedPaid,
        totalPending,
        outstandingBalance: Math.max(0, totalContractValue - totalVerifiedPaid),
      },
      bookings,
      payments,
    })
  } catch (err) {
    next(err)
  }
}

export async function listExpenses(req, res, next) {
  try {
    const expenses = await Expense.find({ ...(req.tenantFilter || {}) })
      .populate('recordedBy', 'name role')
      .sort({ expenseDate: -1 })
    res.json(expenses)
  } catch (err) {
    next(err)
  }
}

export async function createExpense(req, res, next) {
  try {
    const companyId = req.tenantCompanyId || req.body.companyId
    const expense = await Expense.create({
      ...req.body,
      companyId,
      branchId: req.tenantBranchId || req.body.branchId || null,
      recordedBy: req.user._id,
    })
    res.status(201).json(expense)
  } catch (err) {
    next(err)
  }
}

export async function deleteExpense(req, res, next) {
  try {
    const exp = await Expense.findOneAndDelete({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!exp) {
      res.status(404)
      throw new Error('Expense not found')
    }
    res.json({ message: 'Expense deleted', id: exp._id })
  } catch (err) {
    next(err)
  }
}
