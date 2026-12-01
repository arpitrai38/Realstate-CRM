import FollowUpTask from '../models/FollowUpTask.js'
import Lead from '../models/Lead.js'
import Property from '../models/Property.js'
import SiteVisit from '../models/SiteVisit.js'
import { sendNotifications } from '../services/notificationService.js'

export async function getSiteVisitSummary(req, res, next) {
  try {
    const scope = { ...(req.tenantFilter || {}) }
    const [total, scheduled, confirmed, completed, cancelled] = await Promise.all([
      SiteVisit.countDocuments(scope),
      SiteVisit.countDocuments({ ...scope, status: { $in: ['Scheduled', 'Rescheduled'] } }),
      SiteVisit.countDocuments({ ...scope, status: { $in: ['Confirmed', 'Checked In'] } }),
      SiteVisit.countDocuments({ ...scope, status: 'Completed' }),
      SiteVisit.countDocuments({ ...scope, status: 'Cancelled' }),
    ])

    res.json({ total, scheduled, confirmed, completed, cancelled })
  } catch (err) {
    next(err)
  }
}

export async function listSiteVisits(req, res, next) {
  try {
    const filter = { ...(req.tenantFilter || {}) }
    if (req.query.status) filter.status = req.query.status
    if (req.query.salesExecutiveId) filter.salesExecutiveId = req.query.salesExecutiveId
    if (req.query.propertyId) filter.propertyId = req.query.propertyId

    const visits = await SiteVisit.find(filter)
      .populate('customerId', 'name customerCode phone')
      .populate('leadId', 'name leadCode phone')
      .populate('propertyId', 'title propertyCode location city latitude longitude')
      .populate('salesExecutiveId', 'name email role')
      .sort({ scheduledAt: 1 })

    res.json(visits)
  } catch (err) {
    next(err)
  }
}

export async function scheduleSiteVisit(req, res, next) {
  try {
    const companyId = req.tenantCompanyId || req.body.companyId
    const { customerId, leadId, propertyId, salesExecutiveId, scheduledAt, visitNotes = '' } = req.body

    if (!propertyId || !scheduledAt || (!customerId && !leadId)) {
      res.status(400)
      throw new Error('Property, scheduled date/time, and either customer or lead are required')
    }

    const property = await Property.findOne({ _id: propertyId, companyId })
    if (!property) {
      res.status(404)
      throw new Error('Property not found in this company')
    }

    const executiveId = salesExecutiveId || req.user._id
    const visit = await SiteVisit.create({
      companyId,
      branchId: req.tenantBranchId || property.branchId || null,
      visitCode: `SV-${Date.now().toString().slice(-5)}`,
      customerId: customerId || null,
      leadId: leadId || null,
      propertyId,
      salesExecutiveId: executiveId,
      scheduledAt: new Date(scheduledAt),
      visitNotes,
    })

    if (leadId) {
      await Lead.findOneAndUpdate(
        { _id: leadId, companyId, status: { $in: ['New Inquiry', 'Contacted', 'Qualified'] } },
        {
          status: 'Site Visit',
          $push: {
            activityTimeline: {
              $each: [
                {
                  action: 'SITE_VISIT_SCHEDULED',
                  description: `Site visit ${visit.visitCode} scheduled for ${property.title}`,
                  actorId: req.user._id,
                },
              ],
              $position: 0,
            },
          },
        },
      )
    }

    await sendNotifications({
      companyId,
      branchId: visit.branchId,
      recipientIds: [executiveId],
      type: 'site_visit_reminder',
      title: `Site Visit Scheduled: ${visit.visitCode}`,
      message: `Property "${property.title}" scheduled for ${new Date(scheduledAt).toLocaleString()}.`,
      metadata: { siteVisitId: visit._id, propertyId: property._id },
    })

    const populated = await SiteVisit.findById(visit._id)
      .populate('customerId', 'name customerCode phone')
      .populate('leadId', 'name leadCode phone')
      .populate('propertyId', 'title propertyCode location city latitude longitude')
      .populate('salesExecutiveId', 'name email role')

    res.status(201).json(populated)
  } catch (err) {
    next(err)
  }
}

export async function updateSiteVisitStatus(req, res, next) {
  try {
    const { status, scheduledAt, reason = '' } = req.body
    const visit = await SiteVisit.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!visit) {
      res.status(404)
      throw new Error('Site visit not found')
    }

    if (status === 'Rescheduled') {
      if (!scheduledAt) {
        res.status(400)
        throw new Error('New scheduledAt date is required to reschedule')
      }
      visit.rescheduleHistory.push({
        previousDate: visit.scheduledAt,
        newDate: new Date(scheduledAt),
        reason,
      })
      visit.scheduledAt = new Date(scheduledAt)
    } else if (status === 'Cancelled') {
      visit.cancellationReason = reason
    }

    if (status) {
      visit.status = status
    }
    await visit.save()

    res.json(visit)
  } catch (err) {
    next(err)
  }
}

export async function checkInSiteVisit(req, res, next) {
  try {
    const visit = await SiteVisit.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!visit) {
      res.status(404)
      throw new Error('Site visit not found')
    }

    visit.status = 'Checked In'
    visit.checkInAt = new Date()
    if (req.body?.latitude != null && req.body?.longitude != null) {
      visit.checkInLocation = {
        latitude: Number(req.body.latitude),
        longitude: Number(req.body.longitude),
      }
    }
    await visit.save()
    res.json(visit)
  } catch (err) {
    next(err)
  }
}

export async function checkOutSiteVisit(req, res, next) {
  try {
    const { customerFeedback = '', interestRating = 0, visitNotes = '', nextFollowUpDate = null } =
      req.body

    const visit = await SiteVisit.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!visit) {
      res.status(404)
      throw new Error('Site visit not found')
    }

    visit.status = 'Completed'
    visit.checkOutAt = new Date()
    if (!visit.checkInAt) visit.checkInAt = visit.checkOutAt
    visit.customerFeedback = customerFeedback
    visit.interestRating = Number(interestRating) || 0
    if (visitNotes) visit.visitNotes = visitNotes
    if (nextFollowUpDate) visit.nextFollowUpDate = new Date(nextFollowUpDate)
    await visit.save()

    if (nextFollowUpDate) {
      await FollowUpTask.create({
        companyId: visit.companyId,
        branchId: visit.branchId,
        assignedTo: visit.salesExecutiveId,
        createdBy: req.user._id,
        leadId: visit.leadId,
        customerId: visit.customerId,
        propertyId: visit.propertyId,
        title: `Post-visit follow-up (${visit.visitCode})`,
        taskType: 'Follow-up',
        dueDate: new Date(nextFollowUpDate),
        priority: Number(interestRating) >= 4 ? 'High' : 'Medium',
      })
    }

    res.json(visit)
  } catch (err) {
    next(err)
  }
}
