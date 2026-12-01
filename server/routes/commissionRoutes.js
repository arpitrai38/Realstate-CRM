import { Router } from 'express'
import {
  approveCommission,
  calculateCommission,
  getCommissionSummary,
  listCommissions,
  markCommissionPaid,
} from '../controllers/commissionController.js'
import {
  enforceTenantScope,
  protect,
  requirePermission,
} from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase, protect, enforceTenantScope)

router.get('/summary', requirePermission('commissions', 'view'), getCommissionSummary)
router.get('/', requirePermission('commissions', 'view'), listCommissions)
router.post('/calculate', requirePermission('commissions', 'create'), calculateCommission)
router.patch('/:id/approve', requirePermission('commissions', 'approve'), approveCommission)
router.patch('/:id/pay', requirePermission('commissions', 'approve'), markCommissionPaid)

export default router
