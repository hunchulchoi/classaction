import type { CollectionAfterChangeHook, GlobalAfterChangeHook, PayloadRequest } from 'payload'

function snapshot(value: Record<string, unknown> | null | undefined) {
  if (!value) return null
  const serializable = Object.fromEntries(
    Object.entries(value).filter(([key]) => !['createdAt', 'updatedAt', '_status'].includes(key)),
  )
  return JSON.parse(JSON.stringify(serializable)) as Record<string, unknown>
}

async function writeAudit({
  resource,
  doc,
  previousDoc,
  operation,
  req,
}: {
  resource: string
  doc: Record<string, unknown>
  previousDoc?: Record<string, unknown> | null
  operation: 'create' | 'update'
  req: PayloadRequest
}) {
  await req.payload.create({
    collection: 'audit-logs',
    data: {
      resource,
      resourceId: String(doc.id ?? 'global'),
      action: operation,
      actor: req.user?.id,
      occurredAt: new Date().toISOString(),
      reason: typeof doc.auditReason === 'string' ? doc.auditReason : undefined,
      beforeData: snapshot(previousDoc),
      afterData: snapshot(doc),
    },
    overrideAccess: true,
    req,
  })
}

export const recordContentAudit: CollectionAfterChangeHook = async ({
  collection,
  doc,
  operation,
  previousDoc,
  req,
}) => {
  await writeAudit({ resource: collection.slug, doc, operation, previousDoc, req })
  return doc
}

export const recordGlobalAudit: GlobalAfterChangeHook = async ({
  global,
  doc,
  previousDoc,
  req,
}) => {
  await writeAudit({ resource: `global:${global.slug}`, doc, operation: 'update', previousDoc, req })
  return doc
}
