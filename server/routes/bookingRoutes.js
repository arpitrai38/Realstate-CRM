import { Router } from 'express'
import {
  addNegotiationRound,
  approveBooking,
  cancelBooking,
  closeDeal,
  createBooking,
  getBookingById,
  getBookingReceipt,
  getBookingSummary,
  listBookings,
} from '../controllers/bookingController.js'
import {
  enforceTenantScope,
  protect,
  requirePermission,
} from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase, protect, enforceTenantScope)

router.get('/summary', requirePermission('bookings', 'view'), getBookingSummary)

router
  .route('/')
  .get(requirePermission('bookings', 'view'), listBookings)
  .post(requirePermission('bookings', 'create'), createBooking)

router.get('/:id', requirePermission('bookings', 'view'), getBookingById)
router.get('/:id/receipt', requirePermission('bookings', 'view'), getBookingReceipt)
router.post('/:id/negotiations', requirePermission('bookings', 'edit'), addNegotiationRound)
router.patch('/:id/approve', requirePermission('bookings', 'approve'), approveBooking)
router.patch('/:id/close', requirePermission('bookings', 'approve'), closeDeal)
router.patch('/:id/cancel', requirePermission('bookings', 'edit'), cancelBooking)

export default router
