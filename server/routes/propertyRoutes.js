import { Router } from 'express'
import {
  compareProperties,
  createProperty,
  deleteProperty,
  listProperties,
  getPropertyById,
  getPropertySummary,
  updateProperty,
  uploadFloorPlan,
  uploadPropertyDocument,
  uploadPropertyImages,
  verifyProperty,
} from '../controllers/propertyController.js'
import {
  enforceTenantScope,
  protect,
  requirePermission,
} from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'
import { createUploader } from '../middleware/uploadMiddleware.js'

const router = Router()
const uploadImages = createUploader('properties', { imagesOnly: true })
const uploadFloor = createUploader('floor-plans')
const uploadDocs = createUploader('property-docs')

router.use(requireDatabase, protect, enforceTenantScope)

router.get('/summary', requirePermission('properties', 'view'), getPropertySummary)
router.get('/compare', requirePermission('properties', 'view'), compareProperties)

router
  .route('/')
  .get(requirePermission('properties', 'view'), listProperties)
  .post(requirePermission('properties', 'create'), createProperty)

router
  .route('/:id')
  .get(requirePermission('properties', 'view'), getPropertyById)
  .put(requirePermission('properties', 'edit'), updateProperty)
  .delete(requirePermission('properties', 'delete'), deleteProperty)

router.post(
  '/:id/images',
  requirePermission('properties', 'edit'),
  uploadImages.array('images', 8),
  uploadPropertyImages,
)
router.post(
  '/:id/floor-plan',
  requirePermission('properties', 'edit'),
  uploadFloor.single('floorPlan'),
  uploadFloorPlan,
)
router.post(
  '/:id/documents',
  requirePermission('properties', 'edit'),
  uploadDocs.single('document'),
  uploadPropertyDocument,
)
router.patch(
  '/:id/verify',
  requirePermission('properties', 'approve'),
  verifyProperty,
)

export default router
