import { Router } from 'express'
import {
  createEmployee,
  deleteEmployee,
  getEmployeeActivity,
  listEmployees,
  toggleEmployeeStatus,
  updateEmployee,
  uploadEmployeePhoto,
} from '../controllers/employeeController.js'
import { protect, requirePermission } from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'
import { createUploader } from '../middleware/uploadMiddleware.js'

const router = Router()
const uploadAvatar = createUploader('avatars', { imagesOnly: true })

router.use(requireDatabase, protect)

router
  .route('/')
  .get(requirePermission('employees', 'view'), listEmployees)
  .post(requirePermission('employees', 'create'), createEmployee)

router
  .route('/:id')
  .put(requirePermission('employees', 'edit'), updateEmployee)
  .delete(requirePermission('employees', 'delete'), deleteEmployee)

router.patch('/:id/status', requirePermission('employees', 'edit'), toggleEmployeeStatus)
router.post(
  '/:id/photo',
  requirePermission('employees', 'edit'),
  uploadAvatar.single('photo'),
  uploadEmployeePhoto,
)
router.get('/:id/activity', requirePermission('employees', 'view'), getEmployeeActivity)

export default router
