import type { Where } from 'payload'

export function deletedLawsuitListWhere(where?: Where): Where {
  return lawsuitListWhereForState(where, true)
}

function hasDeletedAt(where: unknown, exists: boolean): boolean {
  if (!where || typeof where !== 'object') return false
  const value = where as Record<string, unknown>
  const deletedAt = value.deletedAt
  if (deletedAt && typeof deletedAt === 'object' && (deletedAt as Record<string, unknown>).exists === exists) return true
  return ['and', 'or'].some((key) => Array.isArray(value[key]) && (value[key] as unknown[]).some((item) => hasDeletedAt(item, exists)))
}

export function hasLawsuitDeletedAtState(where: unknown, exists: boolean): boolean {
  return hasDeletedAt(where, exists)
}

export function isDeletedLawsuitListWhere(where: unknown): boolean {
  return hasLawsuitDeletedAtState(where, true)
}

function withoutDeletedAt(where: unknown): unknown {
  if (!where || typeof where !== 'object' || Array.isArray(where)) return where
  const value = where as Record<string, unknown>
  const result: Record<string, unknown> = {}
  for (const [key, child] of Object.entries(value)) {
    if (key === 'deletedAt') continue
    if (key === 'and' || key === 'or') {
      const clauses = (child as unknown[]).map(withoutDeletedAt).filter(Boolean)
      if (clauses.length === 1) Object.assign(result, clauses[0])
      else if (clauses.length > 1) result[key] = clauses
      continue
    }
    result[key] = child
  }
  return Object.keys(result).length ? result : undefined
}

export function lawsuitListWhereForState(where: Where | undefined, deleted: boolean): Where {
  const preserved = withoutDeletedAt(where)
  const state: Where = { deletedAt: { exists: deleted } }
  return preserved ? { and: [preserved as Where, state] } : state
}
