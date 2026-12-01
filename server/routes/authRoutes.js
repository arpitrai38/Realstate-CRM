import { Router } from 'express'
import {
  forgotPassword,
  getMe,
  getSecuritySessions,
  listApprovedCompaniesPublic,
  login,
  logout,
  refreshAccessToken,
  registerCompany,
  registerCustomer,
  resetPassword,
  toggleTwoFactor,
} from '../controllers/authController.js'
import { protect } from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase)

router.get('/public-companies', listApprovedCompaniesPublic)
router.post('/register-company', registerCompany)
router.post('/register-customer', registerCustomer)
router.post('/login', login)
router.post('/refresh', refreshAccessToken)
router.post('/forgot-password', forgotPassword)
router.post('/reset-password', resetPassword)

router.get('/me', protect, getMe)
router.get('/sessions', protect, getSecuritySessions)
router.post('/2fa/toggle', protect, toggleTwoFactor)
router.post('/logout', protect, logout)

export default router
