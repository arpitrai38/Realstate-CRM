import { Router } from 'express'
import {
  browsePortalProperties,
  getMyPortalOverview,
  raiseSupportTicket,
  requestPortalSiteVisit,
  submitPortalInquiry,
  toggleFavouriteProperty,
} from '../controllers/customerPortalController.js'
import { protect } from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase, protect)

router.get('/properties', browsePortalProperties)
router.post('/favourites/:propertyId', toggleFavouriteProperty)
router.post('/inquiries', submitPortalInquiry)
router.post('/site-visits', requestPortalSiteVisit)
router.get('/my-overview', getMyPortalOverview)
router.post('/tickets', raiseSupportTicket)

export default router
