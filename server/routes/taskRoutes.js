import { Router } from 'express'
import {
  completeTask,
  createTask,
  deleteTask,
  getTaskSummary,
  listTasks,
  updateTask,
} from '../controllers/taskController.js'
import {
  enforceTenantScope,
  protect,
  requirePermission,
} from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase, protect, enforceTenantScope)

router.get('/summary', requirePermission('tasks', 'view'), getTaskSummary)

router
  .route('/')
  .get(requirePermission('tasks', 'view'), listTasks)
  .post(requirePermission('tasks', 'create'), createTask)

router
  .route('/:id')
  .put(requirePermission('tasks', 'edit'), updateTask)
  .delete(requirePermission('tasks', 'delete'), deleteTask)

router.patch('/:id/complete', requirePermission('tasks', 'edit'), completeTask)

export default router
