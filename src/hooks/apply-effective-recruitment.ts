import type { CollectionAfterReadHook } from 'payload'
import { effectiveRecruitmentStatus } from '../recruitment/status'

/**
 * 저장값은 놔두고 조회 응답에서만 마감 상태를 보정한다.
 * 스케줄러가 지연되어도 공개/관리자 조회에 기한 지난 모집이 모집중으로 남지 않는다.
 */
export const applyEffectiveRecruitmentStatus: CollectionAfterReadHook = ({ doc }) => ({
  ...doc,
  recruitmentStatus: effectiveRecruitmentStatus(doc, new Date()),
})
