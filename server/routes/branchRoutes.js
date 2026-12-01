import { Router } from 'express'
import {
  createBranch,
  deleteBranch,
  getBranchDetails,
  listBranches,
  toggleBranchStatus,
  updateBranch,
} from '../controllers/branchController.js'
import { protect, requirePermission } from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase, protect)

router
  .route('/')
  .get(requirePermission('branches', 'view'), listBranches)
  .post(requirePermission('branches', 'create'), createBranch)

router
  .route('/:id')
  .get(requirePermission('branches', 'view'), getBranchDetails)
  .put(requirePermission('branches', 'edit'), updateBranch)
  .delete(requirePermission('branches', 'delete'), deleteBranch)

router.patch('/:id/status', requirePermission('branches', 'edit'), toggleBranchStatus)

export default router
