import Booking from '../models/Booking.js'
import Customer from '../models/Customer.js'
import Lead from '../models/Lead.js'
import Payment from '../models/Payment.js'
import Property from '../models/Property.js'
import SiteVisit from '../models/SiteVisit.js'
import SupportTicket from '../models/SupportTicket.js'
import { routeLeadToNearestBranch } from '../services/leadRoutingService.js'

async function resolveCustomerProfile(req) {
  let customer = await Customer.findOne({
    companyId: req.tenantCompanyId,
    userId: req.user._id,
  })
  if (!customer) {
    customer = await Customer.create({
      companyId: req.tenantCompanyId,
      userId: req.user._id,
      customerCode: `CUST-${Date.now().toString().slice(-5)}`,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone || '0000000000',
    })
  }
  return customer
}

export async function browsePortalProperties(req, res, next) {
  try {
    const customer = await resolveCustomerProfile(req)
    const filter = {
      companyId: req.tenantCompanyId,
      status: { $in: ['Available', 'Reserved'] },
    }
    const { search, city, propertyType, minPrice, maxPrice, transactionType } = req.query

    if (city) filter.city = { $regex: city, $options: 'i' }
    if (propertyType) filter.propertyType = propertyType
    if (transactionType) filter.transactionType = transactionType
    if (minPrice || maxPrice) {
      filter.price = {}
      if (minPrice) filter.price.$gte = Number(minPrice)
      if (maxPrice) filter.price.$lte = Number(maxPrice)
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
      ]
    }

    const properties = await Property.find(filter)
      .populate('assignedAgentId', 'name email phone')
      .sort({ isFeatured: -1, createdAt: -1 })

    res.json({
      properties,
      favourites: (customer.favouriteProperties || []).map((id) => id.toString()),
    })
  } catch (err) {
    next(err)
  }
}

export async function toggleFavouriteProperty(req, res, next) {
  try {
    const customer = await resolveCustomerProfile(req)
    const propId = req.params.propertyId

    const exists = customer.favouriteProperties.some((id) => id.toString() === propId)
    if (exists) {
      customer.favouriteProperties = customer.favouriteProperties.filter(
        (id) => id.toString() !== propId,
      )
    } else {
      customer.favouriteProperties.push(propId)
    }
    await customer.save()

    res.json({
      favourites: customer.favouriteProperties.map((id) => id.toString()),
    })
  } catch (err) {
    next(err)
  }
}

export async function submitPortalInquiry(req, res, next) {
  try {
    const customer = await resolveCustomerProfile(req)
    const { propertyId = null, preferredLocation = '', preferredCity = '', preferredPinCode = '', budget = 0, notes = '', customerCoordinates = null } = req.body

    const lead = await Lead.create({
      companyId: req.tenantCompanyId,
      leadCode: `LD-${Date.now().toString().slice(-5)}`,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      source: 'Customer Portal',
      priority: 'Warm',
      budget: Number(budget) || customer.budget || 0,
      preferredLocation,
      preferredCity,
      preferredPinCode,
      ...(customerCoordinates ? { customerCoordinates } : {}),
      interestedProperty: propertyId || null,
      convertedCustomerId: customer._id,
      notes,
      activityTimeline: [
        {
          action: 'PORTAL_INQUIRY',
          description: 'Customer submitted property inquiry via portal',
          actorId: req.user._id,
        },
      ],
    })

    if (customerCoordinates || preferredPinCode || preferredCity || preferredLocation) {
      try {
        await routeLeadToNearestBranch({
          companyId: req.tenantCompanyId,
          lead,
          customerLocation: customerCoordinates,
          actorId: req.user._id,
        })
      } catch {
        // Leave unassigned if no eligible branch currently open
      }
    }

    res.status(201).json(lead)
  } catch (err) {
    next(err)
  }
}

export async function requestPortalSiteVisit(req, res, next) {
  try {
    const customer = await resolveCustomerProfile(req)
    const { propertyId, scheduledAt, visitNotes = '' } = req.body
    if (!propertyId || !scheduledAt) {
      res.status(400)
      throw new Error('Property and preferred date/time are required')
    }

    const property = await Property.findOne({ _id: propertyId, companyId: req.tenantCompanyId })
    if (!property) {
      res.status(404)
      throw new Error('Property not found')
    }

    const visit = await SiteVisit.create({
      companyId: req.tenantCompanyId,
      branchId: property.branchId || null,
      visitCode: `SV-${Date.now().toString().slice(-5)}`,
      customerId: customer._id,
      propertyId: property._id,
      salesExecutiveId: property.assignedAgentId || req.user._id,
      scheduledAt: new Date(scheduledAt),
      visitNotes,
    })

    res.status(201).json(visit)
  } catch (err) {
    next(err)
  }
}

export async function getMyPortalOverview(req, res, next) {
  try {
    const customer = await resolveCustomerProfile(req)
    const [inquiries, visits, bookings, payments, tickets] = await Promise.all([
      Lead.find({
        companyId: req.tenantCompanyId,
        $or: [{ convertedCustomerId: customer._id }, { email: req.user.email }],
      })
        .populate('interestedProperty', 'title propertyCode price location')
        .sort({ createdAt: -1 }),
      SiteVisit.find({ companyId: req.tenantCompanyId, customerId: customer._id })
        .populate('propertyId', 'title location')
        .sort({ scheduledAt: -1 }),
      Booking.find({ companyId: req.tenantCompanyId, customerId: customer._id })
        .populate('propertyId', 'title propertyCode price location')
        .sort({ createdAt: -1 }),
      Payment.find({ companyId: req.tenantCompanyId, customerId: customer._id })
        .populate('bookingId', 'bookingCode')
        .sort({ createdAt: -1 }),
      SupportTicket.find({ raisedBy: req.user._id }).sort({ createdAt: -1 }),
    ])

    res.json({
      customer,
      inquiries,
      visits,
      bookings,
      payments,
      tickets,
    })
  } catch (err) {
    next(err)
  }
}

export async function raiseSupportTicket(req, res, next) {
  try {
    const { subject, category = 'Other', priority = 'Medium', description } = req.body
    if (!subject || !description) {
      res.status(400)
      throw new Error('Subject and description are required')
    }

    const ticket = await SupportTicket.create({
      companyId: req.tenantCompanyId || null,
      raisedBy: req.user._id,
      ticketCode: `TKT-${Date.now().toString().slice(-5)}`,
      subject: subject.trim(),
      category,
      priority,
      description: description.trim(),
    })

    res.status(201).json(ticket)
  } catch (err) {
    next(err)
  }
}
