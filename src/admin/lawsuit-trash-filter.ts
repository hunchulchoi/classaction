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
  if (!where || typeof where !== 'object' || Array.isArray(where)) return false
  const value = where as Record<string, unknown>
  if (value.deletedAt && typeof value.deletedAt === 'object' && (value.deletedAt as Record<string, unknown>).exists === true) return true
  if (Array.isArray(value.and) && value.and.some(isDeletedLawsuitListWhere)) return true
  return Array.isArray(value.or) && value.or.length > 0 && value.or.every(isDeletedLawsuitListWhere)
}

function withoutDeletedAt(where: unknown): unknown {
  if (!where || typeof where !== 'object' || Array.isArray(where)) return where
  const value = where as Record<string, unknown>
  const result: Record<string, unknown> = {}
  for (const [key, child] of Object.entries(value)) {
    if (key === 'deletedAt') continue
    if (key === 'and' || key === 'or') {
      const clauses = Array.isArray(child) ? child.map(withoutDeletedAt).filter(Boolean) : []
      if (clauses.length) result[key] = clauses
      continue
    }
    result[key] = child
  }
  const keys = Object.keys(result)
  if (keys.length === 1 && (keys[0] === 'and' || keys[0] === 'or')) {
    const clauses = result[keys[0]] as unknown[]
    if (clauses.length === 1) return clauses[0]
  }
  return keys.length ? result : undefined
}

/** Payload's filter panel requires OR groups of flat AND predicates.
 * Distribute small nested queries; leave unusually complex queries intact to avoid
 * exponential growth while preserving their exact database filtering semantics.
 */
function filterPanelGroups(where: Where, limit = 64): Where[][] | undefined {
  let groups: Where[][] = [[]]
  for (const [key, value] of Object.entries(where)) {
    if (key !== 'and' && key !== 'or') {
      groups = groups.map((group) => [...group, { [key]: value }])
      continue
    }
    if (!Array.isArray(value)) return undefined
    if (key === 'or') {
      const alternatives: Where[][] = []
      for (const clause of value) {
        const nested = filterPanelGroups(clause as Where, limit)
        if (!nested || alternatives.length + nested.length > limit) return undefined
        alternatives.push(...nested)
      }
      if (groups.length * alternatives.length > limit) return undefined
      groups = groups.flatMap((group) => alternatives.map((alternative) => [...group, ...alternative]))
    } else {
      for (const clause of value) {
        const nested = filterPanelGroups(clause as Where, limit)
        if (!nested || groups.length * nested.length > limit) return undefined
        groups = groups.flatMap((group) => nested.map((alternative) => [...group, ...alternative]))
      }
    }
  }
  return groups
}

export function lawsuitListWhereForState(where: Where | undefined, deleted: boolean): Where {
  const preserved = withoutDeletedAt(where) as Where | undefined
  const state: Where = { deletedAt: { exists: deleted } }
  const groups = preserved ? filterPanelGroups(preserved) : [[]]
  return groups
    ? { or: groups.map((group) => ({ and: [...group, state] })) }
    : { and: [preserved as Where, state] }
}


/** Payload serializes inactive columns with a leading minus sign. */
export function archiveListColumns(columns: string[] | string | undefined): string[] | undefined {
  if (typeof columns === 'string') {
    try { columns = JSON.parse(columns) } catch { return undefined }
  }
  if (!Array.isArray(columns) || !columns.every((column) => typeof column === 'string')) return undefined
  if (columns.includes('deletedAt')) return columns
  if (columns.includes('-deletedAt')) return columns.map((column) => column === '-deletedAt' ? 'deletedAt' : column)
  return [...columns, 'deletedAt']
}

/** Only explicit archive navigation may replace deletion predicates. */
export function requestedLawsuitListWhere(where: Where | undefined, status: string | null): Where | undefined {
  return status === 'deleted' || status === 'active' ? lawsuitListWhereForState(where, status === 'deleted') : where
}
