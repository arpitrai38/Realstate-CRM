import { Router } from 'express'
import {
  addLeadFollowUp,
  convertLeadToCustomer,
  createLead,
  deleteLead,
  getLeadById,
  getLeadSummary,
  importLeadsCsv,
  listLeads,
  submitPublicInquiry,
  updateLead,
  updateLeadStage,
} from '../controllers/leadController.js'
import {
  enforceTenantScope,
  protect,
  requirePermission,
} from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase)

router.post('/public-inquiry', submitPublicInquiry)

router.use(protect, enforceTenantScope)

router.get('/summary', requirePermission('leads', 'view'), getLeadSummary)
router.post('/import-csv', requirePermission('leads', 'create'), importLeadsCsv)

router
  .route('/')
  .get(requirePermission('leads', 'view'), listLeads)
  .post(requirePermission('leads', 'create'), createLead)

router
  .route('/:id')
  .get(requirePermission('leads', 'view'), getLeadById)
  .put(requirePermission('leads', 'edit'), updateLead)
  .delete(requirePermission('leads', 'delete'), deleteLead)

router.patch('/:id/stage', requirePermission('leads', 'edit'), updateLeadStage)
router.post('/:id/follow-ups', requirePermission('leads', 'edit'), addLeadFollowUp)
router.post('/:id/convert', requirePermission('leads', 'edit'), convertLeadToCustomer)

export default router
