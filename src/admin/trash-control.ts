type TrashFieldContext = {
  isTrashed?: boolean
  role?: string
  hasSavePermission?: boolean
  readOnly?: boolean
  lockedByOther: boolean
}

/** Persisted archived documents have a read-only Payload form; restoration is a separate operation. */
export function trashFieldAction(context: TrashFieldContext): 'restore' | 'readonly' | 'edit' {
  if (context.isTrashed) {
    return context.role === 'admin' && context.hasSavePermission && !context.lockedByOther ? 'restore' : 'readonly'
  }
  return context.readOnly || context.lockedByOther ? 'readonly' : 'edit'
}

/** Fixed-format KST avoids Node/browser Intl punctuation differences during hydration. */
export function formatDeletedAt(value: string): string {
  const timestamp = Date.parse(value)
  if (!Number.isFinite(timestamp)) return '삭제 시각 확인 불가'
  return `${new Date(timestamp + 9 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ')} KST`
}

/** Preserve both publicationStatus and Payload version status; server access/locks/hooks remain authoritative. */
export async function restoreArchivedDocument(
  { apiRoute, collectionSlug, id }: { apiRoute: string; collectionSlug: string; id: number | string },
  request: typeof fetch = fetch,
): Promise<Record<string, unknown>> {
  const response = await request(`${apiRoute}/${encodeURIComponent(collectionSlug)}/${encodeURIComponent(String(id))}?trash=true`, {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deletedAt: null }),
  })
  const result = await response.json()
  if (!response.ok) {
    throw new Error(result.errors?.[0]?.message || '문서를 복원하지 못했습니다. 권한 및 편집 잠금을 확인하세요.')
  }
  const doc = result.doc
  if (!doc || String(doc.id) !== String(id) || doc.deletedAt !== null) throw new Error('복원 결과를 확인하지 못했습니다. 다시 확인하세요.')
  return doc
}
