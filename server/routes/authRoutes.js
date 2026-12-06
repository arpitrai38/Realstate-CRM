import { Router } from 'express'
import {
  changeMyPassword,
  deleteMyAvatar,
  forgotPassword,
  getMe,
  getPublicStats,
  getSecuritySessions,
  listApprovedCompaniesPublic,
  login,
  logout,
  refreshAccessToken,
  registerCompany,
  registerCustomer,
  resetPassword,
  toggleTwoFactor,
  updateMyProfile,
  uploadMyAvatar,
  verifyPendingCompanyDocuments,
} from '../controllers/authController.js'
import { protect } from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'
import { createUploader } from '../middleware/uploadMiddleware.js'

const router = Router()
const companyDocUpload = createUploader('company-docs')
const avatarUpload = createUploader('avatars')

router.use(requireDatabase)

router.get('/public-companies', listApprovedCompaniesPublic)
router.get('/public-stats', getPublicStats)
router.post('/register-company', companyDocUpload.single('verificationDocument'), registerCompany)
router.post('/verify-company-documents', companyDocUpload.single('verificationDocument'), verifyPendingCompanyDocuments)
router.post('/register-customer', registerCustomer)
router.post('/login', login)
router.post('/refresh', refreshAccessToken)
router.post('/forgot-password', forgotPassword)
router.post('/reset-password', resetPassword)

router.get('/me', protect, getMe)
router.put('/me', protect, updateMyProfile)
router.post('/me/avatar', protect, avatarUpload.single('avatar'), uploadMyAvatar)
router.delete('/me/avatar', protect, deleteMyAvatar)
router.post('/change-password', protect, changeMyPassword)
router.get('/sessions', protect, getSecuritySessions)
router.post('/2fa/toggle', protect, toggleTwoFactor)
router.post('/logout', protect, logout)

export default router
