import { ValidationError, type CollectionBeforeChangeHook } from 'payload'

type DeletableData = {
  deletedAt?: string | null
  deletedBy?: number | string | null
  featuredImage?: unknown
  bodyMedia?: unknown
  image?: unknown
}

const relationId = (value: unknown): number | string | undefined => {
  if (typeof value === 'number' || typeof value === 'string') return value
  if (value && typeof value === 'object') return (value as { id?: number | string }).id
  return undefined
}

/**
 * 소프트 삭제·복원 시 담당자를 자동 기록한다.
 * deletedAt 키가 없는 부분 수정은 건드리지 않는다.
 */
export const syncDeletedBy: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  if (!data || !('deletedAt' in data)) return data
  const wasDeleted = Boolean(originalDoc?.deletedAt)
  const willDelete = Boolean((data as DeletableData).deletedAt)
  if (!wasDeleted && willDelete) (data as DeletableData).deletedBy = (req?.user?.id as number | undefined) ?? null
  if (wasDeleted && !willDelete) (data as DeletableData).deletedBy = null
  return data
}

const RELATION_CHECKS: { field: keyof DeletableData & string; label: string; many?: boolean }[] = [
  { field: 'featuredImage', label: '대표 이미지' },
  { field: 'bodyMedia', label: '본문 미디어', many: true },
  { field: 'image', label: '이미지' },
]

/**
 * 복원(deletedAt 명시적 해제) 전 관계 무결성을 검사한다.
 * 끊긴 미디어 관계가 있으면 복원을 차단한다.
 */
export const validateRestore: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  if (!data || !('deletedAt' in data)) return data
  const restoring = Boolean(originalDoc?.deletedAt) && !(data as DeletableData).deletedAt
  if (!restoring) return data

  const doc = data as DeletableData
  const missing: string[] = []
  for (const { field, label, many } of RELATION_CHECKS) {
    const raw = doc[field]
    const ids = (many ? (Array.isArray(raw) ? raw : []) : [raw]).map(relationId).filter((id): id is number | string => id !== undefined)
    for (const id of ids) {
      try {
        await req.payload.findByID({ collection: 'media', id, overrideAccess: true })
      } catch {
        missing.push(`${label}(${id})`)
      }
    }
  }
  if (missing.length) {
    throw new ValidationError(
      { errors: [{ message: `복원 불가: 연결된 미디어가 삭제되었습니다 — ${missing.join(', ')}`, path: 'deletedAt' }], req },
      req?.t,
    )
  }
  return data
}
