import { Router } from 'express'
import {
  addCustomerCommunication,
  createCustomer,
  deleteCustomer,
  getCustomerDetails,
  listCustomers,
  updateCustomer,
  uploadCustomerDocument,
} from '../controllers/customerController.js'
import {
  enforceTenantScope,
  protect,
  requirePermission,
} from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'
import { createUploader } from '../middleware/uploadMiddleware.js'

const router = Router()
const uploadDoc = createUploader('customer-docs')

router.use(requireDatabase, protect, enforceTenantScope)

router
  .route('/')
  .get(requirePermission('customers', 'view'), listCustomers)
  .post(requirePermission('customers', 'create'), createCustomer)

router
  .route('/:id')
  .get(requirePermission('customers', 'view'), getCustomerDetails)
  .put(requirePermission('customers', 'edit'), updateCustomer)
  .delete(requirePermission('customers', 'delete'), deleteCustomer)

router.post(
  '/:id/documents',
  requirePermission('customers', 'edit'),
  uploadDoc.single('document'),
  uploadCustomerDocument,
)

router.post(
  '/:id/communications',
  requirePermission('customers', 'edit'),
  addCustomerCommunication,
)

export default router
