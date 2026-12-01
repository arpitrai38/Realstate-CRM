import { Router } from 'express'
import { ROLES } from '../config/roles.js'
import {
  cancelSubscription,
  checkoutSubscription,
  createCoupon,
  createOrUpdatePlan,
  getMySubscription,
  listCoupons,
  listPlans,
} from '../controllers/subscriptionController.js'
import {
  authorizeRoles,
  protect,
  requirePermission,
} from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase)

router.get('/plans', listPlans)

router.use(protect)

router.get('/my-subscription', requirePermission('subscriptions', 'view'), getMySubscription)
router.post('/checkout', requirePermission('subscriptions', 'create'), checkoutSubscription)
router.post('/cancel', requirePermission('subscriptions', 'edit'), cancelSubscription)

router.post('/plans', authorizeRoles(ROLES.SUPER_ADMIN), createOrUpdatePlan)
router.get('/coupons', authorizeRoles(ROLES.SUPER_ADMIN), listCoupons)
router.post('/coupons', authorizeRoles(ROLES.SUPER_ADMIN), createCoupon)

export default router
