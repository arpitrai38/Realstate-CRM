import { Router } from 'express'
import {
  deleteCompanyDocument,
  exportCompanyBackup,
  getCompanyProfile,
  updateCompanyProfile,
  uploadCompanyDocument,
  uploadCompanyLogo,
} from '../controllers/companyController.js'
import { protect, requirePermission } from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'
import { createUploader } from '../middleware/uploadMiddleware.js'

const router = Router()
const uploadLogo = createUploader('logos', { imagesOnly: true })
const uploadDoc = createUploader('company-docs')

router.use(requireDatabase, protect)

router
  .route('/profile')
  .get(requirePermission('settings', 'view'), getCompanyProfile)
  .put(requirePermission('settings', 'edit'), updateCompanyProfile)

router.get('/backup', requirePermission('settings', 'export'), exportCompanyBackup)

router.post(
  '/logo',
  requirePermission('settings', 'edit'),
  uploadLogo.single('logo'),
  uploadCompanyLogo,
)

router.post(
  '/documents',
  requirePermission('documents', 'create'),
  uploadDoc.single('document'),
  uploadCompanyDocument,
)

router.delete(
  '/documents/:docId',
  requirePermission('documents', 'delete'),
  deleteCompanyDocument,
)

export default router
