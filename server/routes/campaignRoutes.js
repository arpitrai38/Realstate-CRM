import { Router } from 'express'
import {
  createCampaign,
  deleteCampaign,
  getCampaignSummary,
  listCampaigns,
  recordCampaignMetrics,
  updateCampaign,
} from '../controllers/campaignController.js'
import {
  enforceTenantScope,
  protect,
  requirePermission,
} from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase, protect, enforceTenantScope)

router.get('/summary', requirePermission('leads', 'view'), getCampaignSummary)

router
  .route('/')
  .get(requirePermission('leads', 'view'), listCampaigns)
  .post(requirePermission('leads', 'create'), createCampaign)

router
  .route('/:id')
  .put(requirePermission('leads', 'edit'), updateCampaign)
  .delete(requirePermission('leads', 'delete'), deleteCampaign)

router.post('/:id/metrics', requirePermission('leads', 'edit'), recordCampaignMetrics)

export default router
