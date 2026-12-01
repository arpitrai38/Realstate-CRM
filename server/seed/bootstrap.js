import { ROLES } from '../config/roles.js'
import PlatformSetting from '../models/PlatformSetting.js'
import SubscriptionPlan from '../models/SubscriptionPlan.js'
import User from '../models/User.js'

const DEFAULT_PLANS = [
  {
    code: 'free_trial',
    name: 'Free Trial',
    description: '14-day full-featured evaluation for growing real estate agencies.',
    monthlyPrice: 0,
    yearlyPrice: 0,
    trialDays: 14,
    limits: { maxBranches: 3, maxEmployees: 15, maxProperties: 100, maxLeads: 500 },
    features: ['3 Branches', '15 Employees', '100 Properties', 'Smart Geo Lead Routing'],
  },
  {
    code: 'basic',
    name: 'Basic Plan',
    description: 'Essential CRM for single or dual-branch brokerages.',
    monthlyPrice: 1999,
    yearlyPrice: 19990,
    trialDays: 0,
    limits: { maxBranches: 2, maxEmployees: 10, maxProperties: 250, maxLeads: 1000 },
    features: ['2 Branches', '10 Employees', '250 Properties', 'GST Invoicing & Reports'],
  },
  {
    code: 'professional',
    name: 'Professional Plan',
    description: 'Multi-branch CRM with AI Assistant & Customer Portal.',
    monthlyPrice: 4999,
    yearlyPrice: 49990,
    trialDays: 0,
    limits: { maxBranches: 10, maxEmployees: 50, maxProperties: 1000, maxLeads: 5000 },
    features: ['10 Branches', '50 Employees', '1,000 Properties', 'AI Sales Assistant & Portal'],
  },
  {
    code: 'enterprise',
    name: 'Enterprise Plan',
    description: 'Unlimited-scale real estate SaaS operations & priority support.',
    monthlyPrice: 9999,
    yearlyPrice: 99990,
    trialDays: 0,
    limits: { maxBranches: 100, maxEmployees: 500, maxProperties: 10000, maxLeads: 50000 },
    features: ['100 Branches', '500 Employees', '10,000 Properties', 'Custom Roles & Dedicated Support'],
  },
]

export async function ensureSuperAdmin() {
  const existing = await User.findOne({ role: ROLES.SUPER_ADMIN })
  if (!existing) {
    const email = (process.env.SUPER_ADMIN_EMAIL || 'superadmin@estateflow.local').toLowerCase().trim()
    const password = process.env.SUPER_ADMIN_PASSWORD || 'ChangeMe123!'
    const passwordHash = await User.hashPassword(password)

    await User.create({
      name: 'Platform Super Admin',
      email,
      passwordHash,
      role: ROLES.SUPER_ADMIN,
      isActive: true,
      emailVerified: true,
    })

    console.log(`Seeded default Super Admin account: ${email}`)
  }

  for (const plan of DEFAULT_PLANS) {
    await SubscriptionPlan.findOneAndUpdate(
      { code: plan.code },
      { $setOnInsert: plan },
      { upsert: true },
    )
  }

  await PlatformSetting.findOneAndUpdate(
    { key: 'global' },
    { $setOnInsert: { key: 'global' } },
    { upsert: true },
  )
}
