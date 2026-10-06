import type { CollectionAfterReadHook } from 'payload'
import { effectiveRecruitmentStatus } from '../recruitment/status'

/**
 * 저장값은 놔두고 공개 응답에서만 마감 상태를 보정한다.
 * 직원(관리자) 조회는 저장 상태를 그대로 봐야 편집 폼이 보정값을 다시 저장하지 않고,
 * 판정 필드가 빠진 부분 조회는 임의 값을 만들지 않는다.
 */
export const applyEffectiveRecruitmentStatus: CollectionAfterReadHook = ({ doc, req }) => {
  if (req?.user || !doc || !('recruitmentStatus' in doc) || !('recruitmentDeadline' in doc)) return doc
  return { ...doc, recruitmentStatus: effectiveRecruitmentStatus(doc, new Date()) }
}
