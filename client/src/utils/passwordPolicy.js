/**
 * Evaluates strong password criteria matching server/utils/passwordUtils.js.
 */
export function evaluatePasswordStrength(password = '') {
  const value = String(password || '')
  const hasSpaces = /\s/.test(value)

  const checks = [
    { key: 'length', label: '8+ chars', passed: value.length >= 8 },
    { key: 'upper', label: 'A-Z', passed: /[A-Z]/.test(value) },
    { key: 'lower', label: 'a-z', passed: /[a-z]/.test(value) },
    { key: 'number', label: '0-9', passed: /[0-9]/.test(value) },
    { key: 'symbol', label: '@#$! symbol', passed: /[^A-Za-z0-9\s]/.test(value) },
  ]

  const passedCount = checks.filter((c) => c.passed).length
  const isValid = passedCount === checks.length && !hasSpaces

  let strengthLabel = 'Weak'
  let color = '#ef4444'
  if (isValid && value.length >= 10) {
    strengthLabel = 'Strong'
    color = '#10b981'
  } else if (isValid) {
    strengthLabel = 'Good'
    color = '#2563eb'
  } else if (passedCount >= 3 && !hasSpaces) {
    strengthLabel = 'Fair'
    color = '#f59e0b'
  }

  return {
    checks,
    hasSpaces,
    passedCount,
    percent: Math.round((passedCount / checks.length) * 100),
    isValid,
    strengthLabel,
    color,
  }
}

export function getPasswordPolicyError(password, label = 'Password') {
  const value = String(password || '')
  const missing = []

  if (value.length < 8) missing.push('at least 8 characters')
  if (!/[A-Z]/.test(value)) missing.push('an uppercase letter (A-Z)')
  if (!/[a-z]/.test(value)) missing.push('a lowercase letter (a-z)')
  if (!/[0-9]/.test(value)) missing.push('a number (0-9)')
  if (!/[^A-Za-z0-9\s]/.test(value)) missing.push('a special symbol (e.g. @, #, $, !)')

  if (/\s/.test(value)) {
    return `${label} must not contain spaces.`
  }

  if (missing.length > 0) {
    return `${label} must include ${missing.join(', ')}.`
  }

  return null
}
