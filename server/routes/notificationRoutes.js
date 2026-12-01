import { Router } from 'express'
import {
  getMyPreferences,
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateMyPreferences,
} from '../controllers/notificationController.js'
import { protect } from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase, protect)

router.get('/', listMyNotifications)
router.patch('/read-all', markAllNotificationsRead)
router.patch('/:id/read', markNotificationRead)
router.route('/preferences').get(getMyPreferences).put(updateMyPreferences)

export default router
