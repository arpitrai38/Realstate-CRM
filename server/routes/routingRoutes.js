import { Router } from 'express'
import {
  geocodeLocationLookup,
  getBranchRoutingReadiness,
  listRoutingLogs,
  reassignBranchLeads,
  routeSingleLead,
  transferLead,
} from '../controllers/routingController.js'
import {
  enforceTenantScope,
  protect,
  requirePermission,
} from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase, protect)

router.post('/geocode', geocodeLocationLookup)
router.get('/branches', requirePermission('leads', 'view'), getBranchRoutingReadiness)
router.get('/logs', requirePermission('leads', 'view'), listRoutingLogs)
router.post('/reassign-branch', requirePermission('leads', 'edit'), reassignBranchLeads)

router.use(enforceTenantScope)

router.post('/leads/:leadId/auto-route', requirePermission('leads', 'edit'), routeSingleLead)
router.post('/leads/:leadId/transfer', requirePermission('leads', 'edit'), transferLead)

export default router
