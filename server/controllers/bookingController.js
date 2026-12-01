import Booking from '../models/Booking.js'
import Company from '../models/Company.js'
import Customer from '../models/Customer.js'
import EmployeeProfile from '../models/EmployeeProfile.js'
import Lead from '../models/Lead.js'
import Property from '../models/Property.js'
import { sendNotifications } from '../services/notificationService.js'
import { logAudit } from '../utils/auditLogger.js'

export async function getBookingSummary(req, res, next) {
  try {
    const scope = { ...(req.tenantFilter || {}) }
    const [total, pendingApproval, confirmed, closed, cancelled, valueAgg] = await Promise.all([
      Booking.countDocuments(scope),
      Booking.countDocuments({ ...scope, status: 'Pending Approval' }),
      Booking.countDocuments({ ...scope, status: 'Confirmed' }),
      Booking.countDocuments({ ...scope, status: 'Closed' }),
      Booking.countDocuments({ ...scope, status: 'Cancelled' }),
      Booking.aggregate([
        { $match: { ...scope, status: { $in: ['Confirmed', 'Closed'] } } },
        { $group: { _id: null, totalDealValue: { $sum: '$finalPayableAmount' } } },
      ]),
    ])

    res.json({
      total,
      pendingApproval,
      confirmed,
      closed,
      cancelled,
      totalDealValue: valueAgg[0]?.totalDealValue || 0,
    })
  } catch (err) {
    next(err)
  }
}

export async function listBookings(req, res, next) {
  try {
    const filter = { ...(req.tenantFilter || {}) }
    if (req.query.status) filter.status = req.query.status
    if (req.query.salesExecutiveId) filter.salesExecutiveId = req.query.salesExecutiveId

    const bookings = await Booking.find(filter)
      .populate('customerId', 'name customerCode phone email')
      .populate('propertyId', 'title propertyCode location city price transactionType status')
      .populate('salesExecutiveId', 'name email role')
      .populate('branchId', 'name city')
      .sort({ createdAt: -1 })

    res.json(bookings)
  } catch (err) {
    next(err)
  }
}

export async function getBookingById(req, res, next) {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
      .populate('customerId', 'name customerCode phone email address city')
      .populate('propertyId', 'title propertyCode location city price transactionType status bhk superBuiltUpArea')
      .populate('salesExecutiveId', 'name email phone role')
      .populate('branchId', 'name city address')
      .populate('approval.approvedBy', 'name role')

    if (!booking) {
      res.status(404)
      throw new Error('Booking not found')
    }

    res.json(booking)
  } catch (err) {
    next(err)
  }
}

export async function createBooking(req, res, next) {
  try {
    const companyId = req.tenantCompanyId || req.body.companyId
    const {
      customerId,
      leadId = null,
      propertyId,
      salesExecutiveId,
      negotiatedPrice,
      discountAmount = 0,
      tokenAmount = 0,
      notes = '',
    } = req.body

    if (!customerId || !propertyId) {
      res.status(400)
      throw new Error('Customer and property are required')
    }

    const [customer, property] = await Promise.all([
      Customer.findOne({ _id: customerId, companyId }),
      Property.findOne({ _id: propertyId, companyId }),
    ])

    if (!customer) {
      res.status(404)
      throw new Error('Customer not found in this company')
    }
    if (!property) {
      res.status(404)
      throw new Error('Property not found in this company')
    }
    if (property.status !== 'Available') {
      res.status(409)
      throw new Error(`Property is currently ${property.status} and cannot be booked`)
    }

    const negPrice = Number(negotiatedPrice ?? property.price)
    const discount = Number(discountAmount) || 0
    const token = Number(tokenAmount) || 0
    const finalPayableAmount = Math.max(0, negPrice - discount)

    const booking = await Booking.create({
      companyId,
      branchId: req.tenantBranchId || property.branchId || customer.branchId || null,
      bookingCode: `BK-${Date.now().toString().slice(-6)}`,
      customerId,
      leadId: leadId || customer.leadId || null,
      propertyId,
      salesExecutiveId: salesExecutiveId || customer.assignedAgentId || req.user._id,
      listedPrice: property.price,
      negotiatedPrice: negPrice,
      discountAmount: discount,
      tokenAmount: token,
      finalPayableAmount,
      negotiationHistory: [
        {
          offeredPrice: negPrice,
          note: `Initial booking offer (Token: ₹${token})`,
          actorId: req.user._id,
        },
      ],
      notes,
    })

    // Reserve property inventory
    property.status = 'Reserved'
    await property.save()

    if (booking.leadId) {
      await Lead.findByIdAndUpdate(booking.leadId, {
        status: 'Booking',
        $push: {
          activityTimeline: {
            $each: [
              {
                action: 'BOOKING_CREATED',
                description: `Created booking ${booking.bookingCode} for ${property.title}`,
                actorId: req.user._id,
              },
            ],
            $position: 0,
          },
        },
      })
    }

    await logAudit({
      companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'BOOKING_CREATED',
      module: 'bookings',
      targetId: booking._id,
      details: { bookingCode: booking.bookingCode, finalPayableAmount },
      ipAddress: req.ip,
    })

    const populated = await Booking.findById(booking._id)
      .populate('customerId', 'name customerCode phone')
      .populate('propertyId', 'title propertyCode location price status')
      .populate('salesExecutiveId', 'name email')

    res.status(201).json(populated)
  } catch (err) {
    next(err)
  }
}

export async function addNegotiationRound(req, res, next) {
  try {
    const { offeredPrice, discountAmount, note = '' } = req.body
    const booking = await Booking.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!booking) {
      res.status(404)
      throw new Error('Booking not found')
    }
    if (booking.status === 'Cancelled' || booking.status === 'Closed') {
      res.status(400)
      throw new Error(`Cannot negotiate a ${booking.status} booking`)
    }

    if (offeredPrice !== undefined) booking.negotiatedPrice = Number(offeredPrice)
    if (discountAmount !== undefined) booking.discountAmount = Number(discountAmount)
    booking.finalPayableAmount = Math.max(0, booking.negotiatedPrice - booking.discountAmount)
    booking.negotiationHistory.unshift({
      offeredPrice: booking.negotiatedPrice,
      note: note || 'Negotiation update',
      actorId: req.user._id,
    })
    await booking.save()

    res.json(booking)
  } catch (err) {
    next(err)
  }
}

export async function approveBooking(req, res, next) {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!booking) {
      res.status(404)
      throw new Error('Booking not found')
    }
    if (booking.status !== 'Pending Approval') {
      res.status(400)
      throw new Error(`Booking is already ${booking.status}`)
    }

    booking.status = 'Confirmed'
    booking.receiptNumber = booking.receiptNumber || `RCPT-${Date.now().toString().slice(-6)}`
    booking.agreementNumber = booking.agreementNumber || `AGR-${Date.now().toString().slice(-6)}`
    booking.approval = {
      approvedBy: req.user._id,
      approvedAt: new Date(),
      note: req.body?.note || 'Approved',
    }
    await booking.save()

    await sendNotifications({
      companyId: booking.companyId,
      branchId: booking.branchId,
      recipientIds: [booking.salesExecutiveId],
      type: 'booking_confirmation',
      title: `Booking Confirmed: ${booking.bookingCode}`,
      message: `Booking ${booking.bookingCode} confirmed. Receipt ${booking.receiptNumber} generated.`,
      metadata: { bookingId: booking._id, bookingCode: booking.bookingCode },
    })

    res.json(booking)
  } catch (err) {
    next(err)
  }
}

export async function closeDeal(req, res, next) {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!booking) {
      res.status(404)
      throw new Error('Booking not found')
    }
    if (booking.status === 'Cancelled') {
      res.status(400)
      throw new Error('Cannot close a cancelled booking')
    }

    booking.status = 'Closed'
    if (!booking.receiptNumber) booking.receiptNumber = `RCPT-${Date.now().toString().slice(-6)}`
    if (!booking.agreementNumber) booking.agreementNumber = `AGR-${Date.now().toString().slice(-6)}`
    await booking.save()

    const property = await Property.findById(booking.propertyId)
    if (property) {
      property.status = property.transactionType === 'Rent' ? 'Rented' : 'Sold'
      await property.save()
    }

    if (booking.leadId) {
      await Lead.findByIdAndUpdate(booking.leadId, { status: 'Closed Won' })
    }

    await EmployeeProfile.findOneAndUpdate(
      { userId: booking.salesExecutiveId, companyId: booking.companyId },
      { $inc: { achievedSales: booking.finalPayableAmount } },
    )

    res.json(booking)
  } catch (err) {
    next(err)
  }
}

export async function cancelBooking(req, res, next) {
  try {
    const { reason = 'Cancelled by request', refundAmount = 0, refundStatus = 'pending' } = req.body
    const booking = await Booking.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!booking) {
      res.status(404)
      throw new Error('Booking not found')
    }

    booking.status = 'Cancelled'
    booking.cancellation = {
      cancelledBy: req.user._id,
      cancelledAt: new Date(),
      reason,
      refundAmount: Number(refundAmount) || booking.tokenAmount || 0,
      refundStatus,
    }
    await booking.save()

    await Property.findByIdAndUpdate(booking.propertyId, { status: 'Available' })

    res.json(booking)
  } catch (err) {
    next(err)
  }
}

export async function getBookingReceipt(req, res, next) {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
      .populate('customerId', 'name customerCode phone email address city')
      .populate('propertyId', 'title propertyCode location city price transactionType')
      .populate('salesExecutiveId', 'name email')

    if (!booking) {
      res.status(404)
      throw new Error('Booking not found')
    }

    const company = await Company.findById(booking.companyId).select(
      'name email phone address city state pinCode gstNumber',
    )

    res.json({
      documentType: 'BOOKING_RECEIPT_AND_AGREEMENT',
      receiptNumber: booking.receiptNumber || booking.bookingCode,
      agreementNumber: booking.agreementNumber || `AGR-${booking.bookingCode}`,
      company,
      booking,
      generatedAt: new Date().toISOString(),
    })
  } catch (err) {
    next(err)
  }
}
