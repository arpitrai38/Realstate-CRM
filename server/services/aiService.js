/**
 * AI-Powered Sales Assistant service.
 * Uses Gemini API when GEMINI_API_KEY is configured, with a deterministic
 * CRM intelligence engine fallback so all features work offline/locally.
 */

async function callGeminiIfConfigured(prompt) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) return null

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8000)

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
        signal: controller.signal,
      },
    )
    if (!res.ok) return null
    const data = await res.json()
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || null
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}

export function analyzeLeadIntelligence(lead) {
  let score = 30
  const factors = []

  if (lead.priority === 'Hot') {
    score += 30
    factors.push('Marked as Hot priority')
  } else if (lead.priority === 'Warm') {
    score += 15
    factors.push('Warm buyer intent')
  }

  if ((lead.budget || 0) >= 5000000) {
    score += 20
    factors.push('Strong qualified budget')
  } else if ((lead.budget || 0) > 0) {
    score += 10
    factors.push('Budget specified')
  }

  if (lead.preferredLocation || lead.preferredCity) {
    score += 10
    factors.push('Clear location preference')
  }

  if (['Site Visit', 'Negotiation', 'Booking'].includes(lead.status)) {
    score += 15
    factors.push(`Progressed to ${lead.status}`)
  }

  if ((lead.followUpHistory || []).length > 0) {
    score += 5
    factors.push('Active follow-up engagement')
  }

  const finalScore = Math.min(100, score)
  const detectedPriority = finalScore >= 75 ? 'Hot' : finalScore >= 50 ? 'Warm' : 'Cold'

  const nextActionMap = {
    'New Inquiry': 'Call within 15 minutes to qualify budget, timeline, and preferred localities.',
    Contacted: 'Share 3 matching property brochures and propose a weekend site visit.',
    Qualified: 'Schedule an on-site property visit and assign a senior sales executive.',
    'Site Visit': 'Follow up within 24 hours of visit for feedback and pricing discussion.',
    Negotiation: 'Prepare comparative pricing sheet and token booking offer.',
    Booking: 'Collect remaining KYC documents and verify token payment receipt.',
    'Closed Won': 'Send welcome kit, payment schedule, and ask for referrals.',
    'Closed Lost': 'Record lost reason and add to 60-day re-engagement campaign.',
  }

  return {
    leadScore: finalScore,
    detectedPriority,
    factors,
    summary: `${lead.name} (${lead.source}) is at "${lead.status}" stage with budget ₹${Number(
      lead.budget || 0,
    ).toLocaleString('en-IN')} targeting ${
      lead.preferredLocation || lead.preferredCity || 'open locations'
    }.`,
    suggestedNextAction: nextActionMap[lead.status] || 'Schedule follow-up call.',
    reviewRequired: true,
  }
}

export function matchPropertiesForLead(lead, properties) {
  const leadBudget = Number(lead.budget) || 0
  const leadLoc = `${lead.preferredLocation || ''} ${lead.preferredCity || ''}`.toLowerCase()
  const reqText = `${lead.propertyRequirements || ''} ${lead.notes || ''}`.toLowerCase()

  const scored = properties
    .filter((p) => p.status === 'Available')
    .map((p) => {
      let matchScore = 40
      const reasons = []

      if (leadBudget > 0) {
        const diffRatio = Math.abs(p.price - leadBudget) / Math.max(1, leadBudget)
        if (diffRatio <= 0.15) {
          matchScore += 30
          reasons.push('Within ±15% of budget')
        } else if (diffRatio <= 0.3) {
          matchScore += 15
          reasons.push('Close to budget range')
        }
      }

      const propLoc = `${p.location || ''} ${p.city || ''}`.toLowerCase()
      if (leadLoc.trim() && (propLoc.includes(leadLoc.trim()) || leadLoc.includes((p.city || '').toLowerCase()))) {
        matchScore += 20
        reasons.push('Matches preferred location/city')
      }

      if (p.bhk && reqText.includes(`${p.bhk}`)) {
        matchScore += 10
        reasons.push(`Matches ${p.bhk} BHK requirement`)
      }

      if (p.isFeatured) {
        matchScore += 5
      }

      return {
        property: p,
        matchScore: Math.min(100, matchScore),
        reasons,
      }
    })

  scored.sort((a, b) => b.matchScore - a.matchScore)
  return scored.slice(0, 5)
}

export function parseNaturalLanguageSearch(queryText, properties) {
  const q = String(queryText || '').toLowerCase()

  const bhkMatch = q.match(/(\d+)\s*bhk/)
  const bhk = bhkMatch ? Number(bhkMatch[1]) : null

  let maxPrice = null
  const lakhMatch = q.match(/(?:under|below|max|within)\s*(\d+(?:\.\d+)?)\s*(?:l|lac|lakh|lakhs)/)
  const crMatch = q.match(/(?:under|below|max|within)\s*(\d+(?:\.\d+)?)\s*(?:cr|crore|crores)/)
  if (lakhMatch) maxPrice = Number(lakhMatch[1]) * 100000
  if (crMatch) maxPrice = Number(crMatch[1]) * 10000000

  let transactionType = null
  if (q.includes('rent')) transactionType = 'Rent'
  else if (q.includes('buy') || q.includes('sale') || q.includes('sell')) transactionType = 'Sell'

  const stopWords = new Set(['bhk', 'flat', 'apartment', 'villa', 'house', 'plot', 'office', 'shop', 'in', 'at', 'near', 'under', 'below', 'max', 'within', 'for', 'rent', 'buy', 'sale', 'lakh', 'lakhs', 'lac', 'cr', 'crore', 'crores', 'a', 'the'])
  const locationKeywords = q
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !/^\d+$/.test(w) && !stopWords.has(w))

  const matches = properties.filter((p) => {
    if (bhk !== null && p.bhk !== bhk) return false
    if (maxPrice !== null && p.price > maxPrice) return false
    if (transactionType && p.transactionType !== transactionType) return false
    if (locationKeywords.length > 0) {
      const hay = `${p.title} ${p.location} ${p.city} ${p.propertyType}`.toLowerCase()
      const hasAny = locationKeywords.some((kw) => hay.includes(kw))
      if (!hasAny) return false
    }
    return true
  })

  return {
    interpretedFilters: { bhk, maxPrice, transactionType, keywords: locationKeywords },
    results: matches,
  }
}

export async function generateSalesDraft({
  mode = 'sales_message',
  lead = null,
  property = null,
  transcript = '',
  customPrompt = '',
}) {
  const contextParts = []
  if (lead) contextParts.push(`Lead: ${lead.name}, Stage: ${lead.status}, Budget: ₹${lead.budget || 0}, Preferred: ${lead.preferredLocation || lead.preferredCity || 'N/A'}`)
  if (property) contextParts.push(`Property: ${property.title} (${property.propertyCode}) at ${property.location}, Price: ₹${property.price}`)
  if (transcript) contextParts.push(`Call Transcript:\n${transcript}`)
  if (customPrompt) contextParts.push(`Instruction: ${customPrompt}`)

  const llmText = await callGeminiIfConfigured(
    `You are an expert Indian Real Estate CRM Sales Assistant. Mode: ${mode}. Keep it concise, polite, and professional.\n${contextParts.join('\n')}`,
  )
  if (llmText) {
    return { provider: 'gemini', text: llmText, reviewRequired: true }
  }

  const leadName = lead?.name || 'Valued Client'
  const propLine = property
    ? `${property.title} in ${property.location} (₹${Number(property.price).toLocaleString('en-IN')})`
    : 'our curated properties matching your requirements'

  let text = ''
  if (mode === 'email') {
    text = `Subject: Exclusive Property Recommendation — ${property?.title || 'EstateFlow CRM'}\n\nDear ${leadName},\n\nThank you for connecting with us. Based on your preferences, we recommend ${propLine}. Please let us know a convenient slot for a guided site visit.\n\nWarm regards,\nSales Advisory Team`
  } else if (mode === 'follow_up') {
    text = `Hi ${leadName}, just checking in regarding ${propLine}. Would you like us to arrange a site visit or share the floor plan & payment schedule this week?`
  } else if (mode === 'call_summary') {
    const snippet = transcript ? transcript.slice(0, 220) : 'Client discussed budget, locality preferences, and timeline.'
    text = `Call Summary:\n• Key Discussion: ${snippet}\n• Sentiment: Interested\n• Recommended Next Step: Share brochure & schedule site visit within 48 hours.`
  } else {
    text = `Hello ${leadName}! We found a strong match for you: ${propLine}. Reply YES to book a site visit or receive complete pricing details.`
  }

  return { provider: 'crm-smart-engine', text, reviewRequired: true }
}

export async function answerAssistantQuery({ message, stats, properties }) {
  const llmText = await callGeminiIfConfigured(
    `You are EstateFlow CRM AI Assistant. Answer concisely using this live context:\nStats: ${JSON.stringify(stats)}\nAvailable Properties Sample: ${properties.slice(0, 5).map((p) => `${p.title} (${p.city}, ₹${p.price})`).join('; ')}\nUser question: ${message}`,
  )
  if (llmText) {
    return { provider: 'gemini', reply: llmText, reviewRequired: true }
  }

  const lower = String(message || '').toLowerCase()
  if (lower.includes('property') || lower.includes('flat') || lower.includes('villa') || lower.includes('price')) {
    const nl = parseNaturalLanguageSearch(message, properties)
    const top = nl.results.slice(0, 3)
    const reply =
      top.length > 0
        ? `Found ${nl.results.length} matching properties. Top picks: ${top
            .map((p) => `${p.title} (${p.city || p.location}, ₹${Number(p.price).toLocaleString('en-IN')})`)
            .join(' | ')}.`
        : `Currently there are ${stats.availableProperties} available properties in inventory.`
    return { provider: 'crm-smart-engine', reply, reviewRequired: true }
  }

  return {
    provider: 'crm-smart-engine',
    reply: `CRM Snapshot: ${stats.totalLeads} total leads (${stats.hotLeads} Hot), ${stats.availableProperties} available properties, and ${stats.confirmedBookings} confirmed/closed deals. Ask me to search properties or suggest next actions for any lead!`,
    reviewRequired: true,
  }
}
