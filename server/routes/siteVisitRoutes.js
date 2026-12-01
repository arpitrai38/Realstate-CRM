import { Router } from 'express'
import {
  checkInSiteVisit,
  checkOutSiteVisit,
  getSiteVisitSummary,
  listSiteVisits,
  scheduleSiteVisit,
  updateSiteVisitStatus,
} from '../controllers/siteVisitController.js'
import {
  enforceTenantScope,
  protect,
  requirePermission,
} from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase, protect, enforceTenantScope)

router.get('/summary', requirePermission('site_visits', 'view'), getSiteVisitSummary)

router
  .route('/')
  .get(requirePermission('site_visits', 'view'), listSiteVisits)
  .post(requirePermission('site_visits', 'create'), scheduleSiteVisit)

router.patch('/:id/status', requirePermission('site_visits', 'edit'), updateSiteVisitStatus)
router.post('/:id/check-in', requirePermission('site_visits', 'edit'), checkInSiteVisit)
router.post('/:id/check-out', requirePermission('site_visits', 'edit'), checkOutSiteVisit)

export default router
