import type { TaskConfig } from 'payload'
import { expiredRecruitmentWhere } from '../recruitment/status'

/**
 * 만료된 모집중 사건을 모집마감으로 전환하는 주기 작업.
 * where 조건으로 멱등하게 동작하며, 실패 시 Payload가 재시도한다.
 */
export const closeExpiredRecruitmentTask: TaskConfig<{ input: object; output: { closed: number } }> = {
  slug: 'closeExpiredRecruitment',
  label: '모집 마감 자동 전환',
  retries: 2,
  schedule: [{ cron: '*/10 * * * *', queue: 'default' }],
  outputSchema: [{ name: 'closed', type: 'number', required: true }],
  handler: async ({ req }) => {
    const result = await req.payload.update({
      collection: 'lawsuits',
      where: expiredRecruitmentWhere(new Date()) as never,
      data: { recruitmentStatus: 'recruitmentClosed' },
      overrideAccess: true,
      depth: 0,
    })
    return { output: { closed: result.docs.length } }
  },
}
