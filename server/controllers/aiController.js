import Booking from '../models/Booking.js'
import Lead from '../models/Lead.js'
import Property from '../models/Property.js'
import {
  analyzeLeadIntelligence,
  answerAssistantQuery,
  generateSalesDraft,
  matchPropertiesForLead,
  parseNaturalLanguageSearch,
} from '../services/aiService.js'

export async function getLeadAiInsights(req, res, next) {
  try {
    const lead = await Lead.findOne({
      _id: req.params.leadId,
      ...(req.tenantFilter || {}),
    })
    if (!lead) {
      res.status(404)
      throw new Error('Lead not found')
    }

    const properties = await Property.find({
      companyId: lead.companyId,
      status: 'Available',
    }).limit(50)

    const intelligence = analyzeLeadIntelligence(lead)
    const recommendations = matchPropertiesForLead(lead, properties)

    res.json({
      lead: { _id: lead._id, name: lead.name, leadCode: lead.leadCode, status: lead.status },
      intelligence,
      recommendations,
    })
  } catch (err) {
    next(err)
  }
}

export async function naturalLanguageSearch(req, res, next) {
  try {
    const { query } = req.body
    if (!query) {
      res.status(400)
      throw new Error('Search query is required')
    }

    const properties = await Property.find({
      ...(req.tenantFilter || {}),
      status: { $ne: 'Archived' },
    }).limit(100)

    const output = parseNaturalLanguageSearch(query, properties)
    res.json(output)
  } catch (err) {
    next(err)
  }
}

export async function generateAiContent(req, res, next) {
  try {
    const { mode = 'sales_message', leadId, propertyId, transcript = '', customPrompt = '' } = req.body

    const [lead, property] = await Promise.all([
      leadId ? Lead.findOne({ _id: leadId, ...(req.tenantFilter || {}) }) : null,
      propertyId ? Property.findOne({ _id: propertyId, ...(req.tenantFilter || {}) }) : null,
    ])

    const result = await generateSalesDraft({
      mode,
      lead,
      property,
      transcript,
      customPrompt,
    })

    res.json(result)
  } catch (err) {
    next(err)
  }
}

export async function chatWithAiAssistant(req, res, next) {
  try {
    const { message } = req.body
    if (!message) {
      res.status(400)
      throw new Error('Message is required')
    }

    const scope = { ...(req.tenantFilter || {}) }
    const [totalLeads, hotLeads, availableProperties, confirmedBookings, properties] =
      await Promise.all([
        Lead.countDocuments(scope),
        Lead.countDocuments({ ...scope, priority: 'Hot' }),
        Property.countDocuments({ ...scope, status: 'Available' }),
        Booking.countDocuments({ ...scope, status: { $in: ['Confirmed', 'Closed'] } }),
        Property.find({ ...scope, status: 'Available' }).limit(30),
      ])

    const result = await answerAssistantQuery({
      message,
      stats: { totalLeads, hotLeads, availableProperties, confirmedBookings },
      properties,
    })

    res.json(result)
  } catch (err) {
    next(err)
  }
}
