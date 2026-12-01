import AuditLog from '../models/AuditLog.js'

/**
 * Records an audit trail entry without interrupting primary request flow on failure.
 */
export async function logAudit({
  companyId = null,
  actorId = null,
  actorRole = '',
  action,
  module,
  targetId = '',
  details = {},
  ipAddress = '',
}) {
  try {
    await AuditLog.create({
      companyId,
      actorId,
      actorRole,
      action,
      module,
      targetId: targetId ? String(targetId) : '',
      details,
      ipAddress,
    })
  } catch (err) {
    console.error(`Audit log error: ${err.message}`)
  }
}
