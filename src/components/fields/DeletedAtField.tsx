'use client'

import { useField } from '@payloadcms/ui'

/**
 * 보관함 이동/복원 버튼. 폼 값만 바꾸므로 실제 반영은 저장 시 이뤄지고
 * beforeChange 훅이 deletedBy 기록·복원 충돌 검사를 수행한다.
 */
export function DeletedAtField({ path, readOnly }: { path?: string; readOnly?: boolean }) {
  const { value, setValue } = useField<string | null>({ path: path ?? 'deletedAt' })
  const deleted = Boolean(value)

  return (
    <div className="field-type date" style={{ display: 'grid', gap: 8 }}>
      <p style={{ margin: 0, fontSize: 13 }}>
        {deleted ? (
          <>보관함에 있음 · 삭제 시각 {new Date(value as string).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}</>
        ) : (
          '공개 가능 상태입니다.'
        )}
      </p>
      <button
        type="button"
        className="btn btn--style-secondary btn--size-small"
        style={{ justifySelf: 'start' }}
        disabled={readOnly}
        onClick={() => setValue(deleted ? null : new Date().toISOString())}
      >
        {deleted ? '보관함에서 복원' : '보관함으로 이동'}
      </button>
      {readOnly ? <p style={{ margin: 0, fontSize: 12, opacity: 0.7 }}>삭제·복원은 관리자 권한이 필요합니다.</p> : null}
    </div>
  )
}
