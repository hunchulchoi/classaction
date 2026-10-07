import type { BaseFilter, Where } from 'payload'

function hasDeletionPredicate(where: unknown): boolean {
  if (!where || typeof where !== 'object' || Array.isArray(where)) return false
  const value = where as Record<string, unknown>
  return Object.hasOwn(value, 'deletedAt') || ['and', 'or'].some((key) =>
    Array.isArray(value[key]) && (value[key] as unknown[]).some(hasDeletionPredicate))
}

/** Server-side list scope, applied before version lookup and pagination.
 * Payload maps id to the version parent, so unattached autosaves are excluded
 * without deleting their content or hiding valid attached drafts.
 */
export const lawsuitAdminBaseFilter: BaseFilter = ({ req }) => {
  const query = req.query ?? {}
  const realDocument: Where = { id: { exists: true } }
  const listPath = `${req.payload?.config.routes.admin ?? '/admin'}/collections/lawsuits`
  // Drawer server functions pass their query separately, not in req.query.
  // Apply only the ID constraint there; let Payload merge its supplied filters.
  if (req.pathname !== listPath && req.pathname !== `${listPath}/`) return realDocument
  const status = query.status
  if (status === 'deleted' || status === 'active') {
    return { and: [realDocument, { deletedAt: { exists: status === 'deleted' } }] }
  }
  // Keep user-created deletion filters, including mixed OR conditions, intact.
  if (hasDeletionPredicate(query.where)) return realDocument
  return { and: [realDocument, { deletedAt: { exists: false } }] }
}
