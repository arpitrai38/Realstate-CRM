export const DOC_META = {
  GST: {
    placeholder: 'e.g. 09AADCA4821L1Z8',
    hint: '15-char GSTIN format',
    pattern: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
    error: 'Enter a valid 15-character GSTIN (e.g. 09AADCA4821L1Z8).',
  },
  PAN: {
    placeholder: 'e.g. AADCA4821L',
    hint: '10-char Company PAN',
    pattern: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
    error: 'Enter a valid 10-character Company PAN (e.g. AADCA4821L).',
  },
  RERA: {
    placeholder: 'e.g. UPRERAPRJ12345',
    hint: '8–30 char RERA ID (letters + digits)',
    pattern: /^(?=.*[A-Z])(?=.*[0-9])[A-Z0-9/-]{8,30}$/,
    error: 'Enter a valid RERA registration number (8–30 alphanumeric characters).',
  },
  Registration: {
    placeholder: 'e.g. U70109UP2026PTC123456',
    hint: '8–25 char CIN / Trade License',
    pattern: /^(?=.*[A-Z])(?=.*[0-9])[A-Z0-9/-]{8,25}$/,
    error: 'Enter a valid Registration / CIN number (8–25 alphanumeric characters).',
  },
}

export function getDocumentNumberError(docType, docNumber) {
  const normalized = String(docNumber || '').trim().toUpperCase()
  if (!normalized) {
    return 'Document number is required for verification.'
  }
  if (/^(.)\1+$/.test(normalized.replace(/[/-]/g, ''))) {
    return 'Please enter a genuine business document number.'
  }
  const meta = DOC_META[docType] || DOC_META.Registration
  if (!meta.pattern.test(normalized)) {
    return meta.error
  }
  return null
}
