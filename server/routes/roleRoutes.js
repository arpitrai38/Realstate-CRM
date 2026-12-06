import { Router } from 'express'
import {
  createCustomRole,
  deleteCustomRole,
  getBuiltInRoles,
  listCompanyRoles,
  updateCustomRole,
} from '../controllers/roleController.js'
import { protect, requirePermission } from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase, protect)

router.get('/built-in', getBuiltInRoles)
router.get('/', requirePermission('roles', 'view'), listCompanyRoles)
router.post('/', requirePermission('roles', 'create'), createCustomRole)
router.put('/:id', requirePermission('roles', 'edit'), updateCustomRole)
router.delete('/:id', requirePermission('roles', 'delete'), deleteCustomRole)

export default router
