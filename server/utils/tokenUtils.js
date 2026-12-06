import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'

const ACCESS_SECRET = () => process.env.JWT_ACCESS_SECRET || 'estateflow_dev_access_secret_2026'
const REFRESH_SECRET = () => process.env.JWT_REFRESH_SECRET || 'estateflow_dev_refresh_secret_2026'

export function signAccessToken(user, extraClaims = {}) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      companyId: user.companyId ? user.companyId.toString() : null,
      branchId: user.branchId ? user.branchId.toString() : null,
      ...extraClaims,
    },
    ACCESS_SECRET(),
    { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m' },
  )
}

export function signRefreshToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      type: 'refresh',
    },
    REFRESH_SECRET(),
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' },
  )
}

export function verifyAccessToken(token) {
  return jwt.verify(token, ACCESS_SECRET())
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, REFRESH_SECRET())
}

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex')
}

export function generateRandomToken() {
  return crypto.randomBytes(32).toString('hex')
}
