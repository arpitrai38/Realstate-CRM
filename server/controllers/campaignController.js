import Campaign from '../models/Campaign.js'

export async function getCampaignSummary(req, res, next) {
  try {
    const scope = { ...(req.tenantFilter || {}) }
    const campaigns = await Campaign.find(scope).lean()

    const totalBudget = campaigns.reduce((sum, c) => sum + (c.budget || 0), 0)
    const totalSpent = campaigns.reduce((sum, c) => sum + (c.spent || 0), 0)
    const totalLeads = campaigns.reduce((sum, c) => sum + (c.leadsGenerated || 0), 0)
    const totalConversions = campaigns.reduce((sum, c) => sum + (c.conversions || 0), 0)
    const totalRevenue = campaigns.reduce((sum, c) => sum + (c.revenueAttributed || 0), 0)
    const activeCount = campaigns.filter((c) => c.status === 'Active').length
    const conversionRate = totalLeads > 0 ? Math.round((totalConversions / totalLeads) * 100) : 0
    const roiPercent =
      totalSpent > 0 ? Math.round(((totalRevenue - totalSpent) / totalSpent) * 100) : 0

    res.json({
      totalCampaigns: campaigns.length,
      activeCount,
      totalBudget,
      totalSpent,
      totalLeads,
      totalConversions,
      conversionRate,
      totalRevenue,
      roiPercent,
    })
  } catch (err) {
    next(err)
  }
}

export async function listCampaigns(req, res, next) {
  try {
    const filter = { ...(req.tenantFilter || {}) }
    if (req.query.channel) filter.channel = req.query.channel
    if (req.query.status) filter.status = req.query.status

    const campaigns = await Campaign.find(filter)
      .populate('promotedPropertyId', 'title propertyCode price')
      .sort({ createdAt: -1 })

    res.json(campaigns)
  } catch (err) {
    next(err)
  }
}

export async function createCampaign(req, res, next) {
  try {
    const companyId = req.tenantCompanyId || req.body.companyId
    const campaign = await Campaign.create({
      ...req.body,
      companyId,
      branchId: req.tenantBranchId || req.body.branchId || null,
      createdBy: req.user._id,
      promotedPropertyId: req.body.promotedPropertyId || null,
      referralCode:
        req.body.channel === 'Referral' && !req.body.referralCode
          ? `REF-${Date.now().toString().slice(-5)}`
          : req.body.referralCode || '',
    })

    res.status(201).json(campaign)
  } catch (err) {
    next(err)
  }
}

export async function updateCampaign(req, res, next) {
  try {
    const payload = { ...req.body }
    delete payload.companyId

    const campaign = await Campaign.findOneAndUpdate(
      { _id: req.params.id, ...(req.tenantFilter || {}) },
      payload,
      { new: true, runValidators: true },
    )
    if (!campaign) {
      res.status(404)
      throw new Error('Campaign not found')
    }
    res.json(campaign)
  } catch (err) {
    next(err)
  }
}

export async function recordCampaignMetrics(req, res, next) {
  try {
    const { leadsDelta = 0, conversionsDelta = 0, spentDelta = 0, revenueDelta = 0 } = req.body
    const campaign = await Campaign.findOneAndUpdate(
      { _id: req.params.id, ...(req.tenantFilter || {}) },
      {
        $inc: {
          leadsGenerated: Number(leadsDelta) || 0,
          conversions: Number(conversionsDelta) || 0,
          spent: Number(spentDelta) || 0,
          revenueAttributed: Number(revenueDelta) || 0,
        },
      },
      { new: true },
    )
    if (!campaign) {
      res.status(404)
      throw new Error('Campaign not found')
    }
    res.json(campaign)
  } catch (err) {
    next(err)
  }
}

export async function deleteCampaign(req, res, next) {
  try {
    const campaign = await Campaign.findOneAndDelete({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!campaign) {
      res.status(404)
      throw new Error('Campaign not found')
    }
    res.json({ message: 'Campaign deleted', id: campaign._id })
  } catch (err) {
    next(err)
  }
}
