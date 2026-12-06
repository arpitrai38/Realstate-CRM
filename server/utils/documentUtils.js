export const ALLOWED_DOC_TYPES = ['Registration', 'GST', 'PAN', 'RERA', 'Agreement', 'Other']

const DOC_RULES = {
  GST: {
    pattern: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
    error: 'Enter a valid 15-character GSTIN (e.g. 09AADCA4821L1Z8).',
  },
  PAN: {
    pattern: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
    error: 'Enter a valid 10-character Company PAN (e.g. AADCA4821L).',
  },
  RERA: {
    pattern: /^(?=.*[A-Z])(?=.*[0-9])[A-Z0-9/-]{8,30}$/,
    error: 'Enter a valid RERA registration number (8–30 alphanumeric characters, e.g. UPRERAPRJ12345).',
  },
  Registration: {
    pattern: /^(?=.*[A-Z])(?=.*[0-9])[A-Z0-9/-]{8,25}$/,
    error: 'Enter a valid Registration / CIN number (8–25 alphanumeric characters, e.g. U70109UP2026PTC123456).',
  },
  Agreement: {
    pattern: /^(?=.*[A-Z])(?=.*[0-9])[A-Z0-9/-]{8,30}$/,
    error: 'Enter a valid Agreement reference number (8–30 alphanumeric characters).',
  },
  Other: {
    pattern: /^(?=.*[A-Z])(?=.*[0-9])[A-Z0-9/-]{8,30}$/,
    error: 'Enter a valid business document number (8–30 alphanumeric characters).',
  },
}

export function normalizeDocumentNumber(docNumber) {
  return String(docNumber || '').trim().toUpperCase()
}

export function getBusinessDocumentError(docType, docNumber) {
  const normalized = normalizeDocumentNumber(docNumber)
  if (!normalized) {
    return 'Document number is required for verification.'
  }
  if (/^(.)\1+$/.test(normalized.replace(/[/-]/g, ''))) {
    return 'Please enter a genuine business document number.'
  }

  const rule = DOC_RULES[docType] || DOC_RULES.Other
  if (!rule.pattern.test(normalized)) {
    return rule.error
  }

  return null
}
