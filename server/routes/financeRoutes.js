import { Router } from 'express'
import {
  createExpense,
  deleteExpense,
  getCustomerLedger,
  getFinanceSummary,
  getPaymentInvoice,
  listExpenses,
  listPayments,
  recordPayment,
  verifyPayment,
} from '../controllers/financeController.js'
import {
  enforceTenantScope,
  protect,
  requirePermission,
} from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase, protect, enforceTenantScope)

router.get('/summary', requirePermission('payments', 'view'), getFinanceSummary)
router.get('/ledger/:customerId', requirePermission('payments', 'view'), getCustomerLedger)

router
  .route('/payments')
  .get(requirePermission('payments', 'view'), listPayments)
  .post(requirePermission('payments', 'create'), recordPayment)

router.get('/payments/:id/invoice', requirePermission('payments', 'view'), getPaymentInvoice)
router.patch('/payments/:id/verify', requirePermission('payments', 'approve'), verifyPayment)

router
  .route('/expenses')
  .get(requirePermission('payments', 'view'), listExpenses)
  .post(requirePermission('payments', 'create'), createExpense)

router.delete('/expenses/:id', requirePermission('payments', 'delete'), deleteExpense)

export default router
