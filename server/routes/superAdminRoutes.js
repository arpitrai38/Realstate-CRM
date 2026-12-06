import { Router } from 'express'
import { ROLES } from '../config/roles.js'
import {
  getCompanyDetails,
  getGlobalSettings,
  getSuperAdminOverview,
  impersonateCompany,
  listAdminAuditLogs,
  listAllTransactions,
  listCompanies,
  listSupportTickets,
  updateCompanyStatus,
  updateGlobalSettings,
  updateSupportTicket,
} from '../controllers/superAdminController.js'
import { authorizeRoles, protect } from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase, protect, authorizeRoles(ROLES.SUPER_ADMIN))

router.get('/overview', getSuperAdminOverview)
router.get('/companies', listCompanies)
router.get('/companies/:id', getCompanyDetails)
router.patch('/companies/:id/status', updateCompanyStatus)
router.post('/companies/:id/impersonate', impersonateCompany)
router.get('/transactions', listAllTransactions)
router.get('/tickets', listSupportTickets)
router.patch('/tickets/:id', updateSupportTicket)
router.route('/settings').get(getGlobalSettings).put(updateGlobalSettings)
router.get('/audit-logs', listAdminAuditLogs)

export default router
