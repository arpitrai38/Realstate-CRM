import { Router } from 'express'
import {
  addOwnerCommunication,
  createOwner,
  deleteOwner,
  getOwnerDetails,
  listOwners,
  updateOwner,
  uploadOwnerDocument,
} from '../controllers/ownerController.js'
import {
  enforceTenantScope,
  protect,
  requirePermission,
} from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'
import { createUploader } from '../middleware/uploadMiddleware.js'

const router = Router()
const uploadDoc = createUploader('owner-docs')

router.use(requireDatabase, protect, enforceTenantScope)

router
  .route('/')
  .get(requirePermission('owners', 'view'), listOwners)
  .post(requirePermission('owners', 'create'), createOwner)

router
  .route('/:id')
  .get(requirePermission('owners', 'view'), getOwnerDetails)
  .put(requirePermission('owners', 'edit'), updateOwner)
  .delete(requirePermission('owners', 'delete'), deleteOwner)

router.post(
  '/:id/documents',
  requirePermission('owners', 'edit'),
  uploadDoc.single('document'),
  uploadOwnerDocument,
)

router.post(
  '/:id/communications',
  requirePermission('owners', 'edit'),
  addOwnerCommunication,
)

export default router
