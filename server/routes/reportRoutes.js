import { Router } from 'express'
import {
  exportReportCsv,
  getAnalyticsReport,
  getRoleDashboard,
} from '../controllers/reportController.js'
import {
  enforceTenantScope,
  protect,
  requirePermission,
} from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase, protect)

router.get('/dashboard', enforceTenantScope, getRoleDashboard)
router.get('/analytics', enforceTenantScope, requirePermission('reports', 'view'), getAnalyticsReport)
router.get('/export', enforceTenantScope, requirePermission('reports', 'export'), exportReportCsv)

export default router
