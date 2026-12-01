import { Router } from 'express'
import {
  chatWithAiAssistant,
  generateAiContent,
  getLeadAiInsights,
  naturalLanguageSearch,
} from '../controllers/aiController.js'
import { enforceTenantScope, protect } from '../middleware/authMiddleware.js'
import { requireDatabase } from '../middleware/errorMiddleware.js'

const router = Router()

router.use(requireDatabase, protect, enforceTenantScope)

router.post('/lead-insights/:leadId', getLeadAiInsights)
router.post('/nl-search', naturalLanguageSearch)
router.post('/generate-message', generateAiContent)
router.post('/chat', chatWithAiAssistant)

export default router
