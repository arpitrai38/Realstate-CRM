import { Router } from 'express'
import {
  deleteDocument,
  getAgreementTemplates,
  getDocumentSummary,
  listDocuments,
  signDocument,
  uploadDocument,
  uploadNewVersion,
  verifyDocument,
} from '../controllers/documentController.js'
import {
  enforceTenantScope,
  protect,
  requirePermission,
} from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'
import { createUploader } from '../middleware/uploadMiddleware.js'

const router = Router()
const uploadLegalDoc = createUploader('legal-docs')

router.use(requireDatabase, protect, enforceTenantScope)

router.get('/summary', requirePermission('documents', 'view'), getDocumentSummary)
router.get('/templates', requirePermission('documents', 'view'), getAgreementTemplates)

router
  .route('/')
  .get(requirePermission('documents', 'view'), listDocuments)
  .post(
    requirePermission('documents', 'create'),
    uploadLegalDoc.single('document'),
    uploadDocument,
  )

router.post(
  '/:id/version',
  requirePermission('documents', 'edit'),
  uploadLegalDoc.single('document'),
  uploadNewVersion,
)
router.patch('/:id/verify', requirePermission('documents', 'approve'), verifyDocument)
router.patch('/:id/sign', requirePermission('documents', 'edit'), signDocument)
router.delete('/:id', requirePermission('documents', 'delete'), deleteDocument)

export default router
