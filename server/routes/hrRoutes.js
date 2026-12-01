import { Router } from 'express'
import {
  applyLeave,
  checkIn,
  checkOut,
  listAttendance,
  listLeaves,
  reviewLeave,
} from '../controllers/hrController.js'
import { protect, requirePermission } from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase, protect)

router.post('/attendance/check-in', checkIn)
router.post('/attendance/check-out', checkOut)
router.get('/attendance', listAttendance)

router.post('/leaves', applyLeave)
router.get('/leaves', listLeaves)
router.patch('/leaves/:id/review', requirePermission('employees', 'approve'), reviewLeave)

export default router
