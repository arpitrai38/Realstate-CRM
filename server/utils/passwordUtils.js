/**
 * Enforces strong password complexity across all account creation,
 * password change, and password reset endpoints.
 */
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

export function assertStrongPassword(res, password, label = 'Password') {
  const error = getPasswordPolicyError(password, label)
  if (error) {
    res.status(400)
    throw new Error(error)
  }
}
