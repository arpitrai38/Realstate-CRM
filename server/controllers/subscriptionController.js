import Company from '../models/Company.js'
import Coupon from '../models/Coupon.js'
import SubscriptionPlan from '../models/SubscriptionPlan.js'
import SubscriptionTransaction from '../models/SubscriptionTransaction.js'
import { logAudit } from '../utils/auditLogger.js'

export async function listPlans(req, res, next) {
  try {
    const plans = await SubscriptionPlan.find({ isActive: true }).sort({ monthlyPrice: 1 })
    res.json(plans)
  } catch (err) {
    next(err)
  }
}

export async function createOrUpdatePlan(req, res, next) {
  try {
    const { code, name, description, monthlyPrice, yearlyPrice, trialDays, limits, features } =
      req.body
    if (!code || !name) {
      res.status(400)
      throw new Error('Plan code and name are required')
    }

    const plan = await SubscriptionPlan.findOneAndUpdate(
      { code: code.toLowerCase().trim() },
      {
        code: code.toLowerCase().trim(),
        name,
        description,
        monthlyPrice: Number(monthlyPrice) || 0,
        yearlyPrice: Number(yearlyPrice) || 0,
        trialDays: Number(trialDays) || 0,
        limits,
        features,
        isActive: true,
      },
      { new: true, upsert: true, runValidators: true },
    )

    res.status(201).json(plan)
  } catch (err) {
    next(err)
  }
}

export async function getMySubscription(req, res, next) {
  try {
    if (!req.tenantCompanyId) {
      res.status(400)
      throw new Error('Company context is required')
    }

    const [company, transactions, plans] = await Promise.all([
      Company.findById(req.tenantCompanyId),
      SubscriptionTransaction.find({ companyId: req.tenantCompanyId }).sort({ createdAt: -1 }),
      SubscriptionPlan.find({ isActive: true }).sort({ monthlyPrice: 1 }),
    ])

    const currentPlan = plans.find((p) => p.code === company.subscriptionPlan) || null
    const msLeft = company.subscriptionExpiresAt
      ? new Date(company.subscriptionExpiresAt) - new Date()
      : 0
    const daysRemaining = Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)))

    res.json({
      company: {
        id: company._id,
        name: company.name,
        subscriptionPlan: company.subscriptionPlan,
        subscriptionStatus: company.subscriptionStatus,
        subscriptionExpiresAt: company.subscriptionExpiresAt,
        usageLimits: company.usageLimits,
        daysRemaining,
        expiringSoon: daysRemaining <= 7,
      },
      currentPlan,
      transactions,
      availablePlans: plans,
    })
  } catch (err) {
    next(err)
  }
}

export async function checkoutSubscription(req, res, next) {
  try {
    const companyId = req.tenantCompanyId
    const { planCode, billingCycle = 'monthly', couponCode = '', paymentGateway = 'TestCheckout' } =
      req.body

    const [company, plan] = await Promise.all([
      Company.findById(companyId),
      SubscriptionPlan.findOne({ code: String(planCode || '').toLowerCase(), isActive: true }),
    ])

    if (!company || !plan) {
      res.status(404)
      throw new Error('Company or subscription plan not found')
    }

    const baseAmount = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice
    let discountAmount = 0
    let appliedCoupon = ''

    if (couponCode) {
      const coupon = await Coupon.findOne({
        code: couponCode.toUpperCase().trim(),
        isActive: true,
      })
      if (!coupon) {
        res.status(400)
        throw new Error('Invalid or inactive coupon code')
      }
      if (coupon.expiresAt && coupon.expiresAt < new Date()) {
        res.status(400)
        throw new Error('Coupon has expired')
      }
      if (coupon.usedCount >= coupon.maxUses) {
        res.status(400)
        throw new Error('Coupon usage limit reached')
      }

      discountAmount = Math.round(((baseAmount * coupon.discountPercent) / 100) * 100) / 100
      appliedCoupon = coupon.code
      coupon.usedCount += 1
      await coupon.save()
    }

    const finalAmount = Math.max(0, baseAmount - discountAmount)
    const durationDays =
      plan.code === 'free_trial' ? plan.trialDays || 14 : billingCycle === 'yearly' ? 365 : 30
    const startsAt = new Date()
    const expiresAt = new Date(startsAt.getTime() + durationDays * 24 * 60 * 60 * 1000)

    const transaction = await SubscriptionTransaction.create({
      companyId,
      planCode: plan.code,
      billingCycle: plan.code === 'free_trial' ? 'trial' : billingCycle,
      amount: baseAmount,
      discountAmount,
      finalAmount,
      couponCode: appliedCoupon,
      paymentGateway,
      transactionRef: `TXN-${Date.now().toString().slice(-7)}`,
      invoiceNumber: `SUB-INV-${Date.now().toString().slice(-6)}`,
      status: 'Paid',
      startsAt,
      expiresAt,
    })

    company.subscriptionPlan = plan.code
    company.subscriptionStatus = plan.code === 'free_trial' ? 'trial' : 'active'
    company.subscriptionExpiresAt = expiresAt
    company.usageLimits = {
      maxBranches: plan.limits.maxBranches,
      maxEmployees: plan.limits.maxEmployees,
      maxProperties: plan.limits.maxProperties,
      maxLeads: plan.limits.maxLeads,
    }
    await company.save()

    await logAudit({
      companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'SUBSCRIPTION_CHECKOUT',
      module: 'subscriptions',
      targetId: transaction._id,
      details: { planCode: plan.code, billingCycle, finalAmount, appliedCoupon },
      ipAddress: req.ip,
    })

    res.status(201).json({
      message: `Subscription updated to ${plan.name}`,
      company,
      transaction,
    })
  } catch (err) {
    next(err)
  }
}

export async function cancelSubscription(req, res, next) {
  try {
    const company = await Company.findByIdAndUpdate(
      req.tenantCompanyId,
      { subscriptionStatus: 'cancelled' },
      { new: true },
    )
    res.json({ message: 'Subscription renewal cancelled', company })
  } catch (err) {
    next(err)
  }
}

export async function listCoupons(req, res, next) {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 })
    res.json(coupons)
  } catch (err) {
    next(err)
  }
}

export async function createCoupon(req, res, next) {
  try {
    const { code, discountPercent, maxUses = 100, expiresAt = null } = req.body
    if (!code || !discountPercent) {
      res.status(400)
      throw new Error('Coupon code and discountPercent are required')
    }

    const coupon = await Coupon.create({
      code: code.toUpperCase().trim(),
      discountPercent: Number(discountPercent),
      maxUses: Number(maxUses) || 100,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    })
    res.status(201).json(coupon)
  } catch (err) {
    next(err)
  }
}
