import type { TaskConfig } from 'payload'
import { expiredRecruitmentWhere } from '../recruitment/status'

/**
 * 만료된 모집중 사건을 모집마감으로 전환하는 주기 작업.
 * db.updateMany는 조건을 쓰기 시점에 평가하므로 동시 수정과의 경합에서도 안전하고,
 * 한 번의 조건부 UPDATE로 멱등하다. 실패는 예외로 던져 Payload가 재시도한다.
 */
export const closeExpiredRecruitmentTask: TaskConfig<{ input: object; output: { closed: number } }> = {
  slug: 'closeExpiredRecruitment',
  label: '모집 마감 자동 전환',
  retries: 2,
  schedule: [{ cron: '*/10 * * * *', queue: 'default' }],
  outputSchema: [{ name: 'closed', type: 'number', required: true }],
  handler: async ({ req }) => {
    const now = new Date()
    const updated = await req.payload.db.updateMany({
      collection: 'lawsuits',
      where: expiredRecruitmentWhere(now) as never,
      data: { recruitmentStatus: 'recruitmentClosed' },
      returning: true,
    })
    const docs = Array.isArray(updated) ? updated : []
    // updateMany는 컬렉션 훅을 거치지 않으므로 감사 기록을 직접 남긴다.
    for (const doc of docs) {
      await req.payload.create({
        collection: 'audit-logs',
        overrideAccess: true,
        data: {
          resource: 'lawsuits',
          resourceId: String((doc as { id: unknown }).id),
          action: 'update',
          occurredAt: now.toISOString(),
          reason: '모집 기한 경과 자동 마감',
          afterData: { recruitmentStatus: 'recruitmentClosed' },
        } as never,
      })
    }
    return { output: { closed: docs.length } }
  },
}
