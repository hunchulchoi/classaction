'use client'

import { useAuth, useConfig, useDocumentInfo, useField } from '@payloadcms/ui'
import { useId, useState } from 'react'
import { formatDeletedAt, restoreArchivedDocument, trashFieldAction } from '../../admin/trash-control'

/**
 * 이동은 폼 저장으로, 이미 보관된 문서의 복원은 Payload 복원 동작으로 반영한다.
 * beforeChange 훅이 deletedBy 기록·복원 충돌 검사를 수행한다.
 */
export function DeletedAtField({ path, readOnly }: { path?: string; readOnly?: boolean }) {
  const { value, setValue } = useField<string | null>({ path: path ?? 'deletedAt' })
  const { user } = useAuth()
  const { config: { routes: { api } } } = useConfig()
  const { id, collectionSlug, isTrashed, hasSavePermission, documentIsLocked, isLocked, currentEditor } = useDocumentInfo()
  const [confirming, setConfirming] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const [restoreError, setRestoreError] = useState('')
  const confirmationID = useId()
  const editorID = typeof currentEditor === 'object' && currentEditor ? currentEditor.id : currentEditor
  const lockedByOther = Boolean((documentIsLocked ?? isLocked) && String(editorID) !== String(user?.id))
  const action = trashFieldAction({ isTrashed, hasSavePermission, role: user?.role as string | undefined, readOnly, lockedByOther })
  const deleted = Boolean(value)
  const restore = async () => {
    if (action !== 'restore' || id == null || !collectionSlug || restoring) return
    setRestoring(true)
    setRestoreError('')
    try {
      await restoreArchivedDocument({ apiRoute: api, collectionSlug, id })
      // A full reload resets Payload's read-only form and saved field state together.
      window.location.reload()
    } catch (error) {
      setRestoreError(error instanceof Error ? error.message : '문서를 복원하지 못했습니다.')
      setRestoring(false)
    }
  }

  return (
    <div className="field-type date" style={{ display: 'grid', gap: 8 }}>
      <p style={{ margin: 0, fontSize: 13 }}>
        {deleted ? (
          <>보관함에 있음 · 삭제 시각 {formatDeletedAt(value as string)}</>
        ) : (
          '공개 가능 상태입니다.'
        )}
      </p>
      {action === 'restore' && id != null && collectionSlug ? (
        <>
          <button type="button" className="btn btn--style-secondary btn--size-small" style={{ justifySelf: 'start' }} disabled={restoring} onClick={() => setConfirming(true)}>보관함에서 복원</button>
          {confirming && <div role="group" aria-labelledby={confirmationID}>
            <p id={confirmationID}>이전 게시 상태를 유지하여 복원합니다. 발행 문서는 다시 공개됩니다.</p>
            <button type="button" className="btn btn--style-primary btn--size-small" disabled={restoring} onClick={() => void restore()}>{restoring ? '복원 중…' : '복원 확인'}</button>
            <button type="button" className="btn btn--style-secondary btn--size-small" disabled={restoring} onClick={() => { setConfirming(false); setRestoreError('') }}>취소</button>
          </div>}
          {restoreError && <p role="alert">{restoreError}</p>}
        </>
      ) : <button
        type="button"
        className="btn btn--style-secondary btn--size-small"
        style={{ justifySelf: 'start' }}
        disabled={action === 'readonly'}
        onClick={() => setValue(deleted ? null : new Date().toISOString())}
      >
        {deleted ? '보관함에서 복원' : '보관함으로 이동'}
      </button>}
      {action === 'restore' ? <p style={{ margin: 0, fontSize: 12, opacity: 0.7 }}>복원 확인 후 보관함에서 즉시 복원됩니다.</p> : null}
      {action === 'readonly' ? <p style={{ margin: 0, fontSize: 12, opacity: 0.7 }}>{lockedByOther ? '다른 사용자가 편집 중입니다. 잠금 해제 후 다시 시도하세요.' : '현재 계정으로는 이 문서를 변경할 수 없습니다.'}</p> : null}
    </div>
  )
}
