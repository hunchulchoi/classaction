import { getPayload } from 'payload'
import config from '@/payload.config'
import { pickCtaCandidate, type CtaDoc } from '@/lawsuits/cta'

/**
 * 하단 고정 CTA (UI-201).
 * 상세에서는 현재 사건을 우선 후보로, 없으면 우선순위 상위 후보를 보여준다.
 * 후보 0건이거나 설정 OFF면 렌더하지 않는다.
 */
export async function CtaBar({ current }: { current?: CtaDoc }) {
  const payload = await getPayload({ config })
  const settings = (await payload.findGlobal({ slug: 'site-settings', overrideAccess: true }).catch(() => undefined)) as
    | { mainCtaEnabled?: boolean; mainCtaLabel?: string }
    | undefined
  if (settings?.mainCtaEnabled === false) return null

  const now = new Date()
  let candidate: CtaDoc | undefined
  if (current) candidate = pickCtaCandidate([current], now)
  if (!candidate) {
    const result = await payload.find({
      collection: 'lawsuits',
      where: { and: [{ publicationStatus: { equals: 'published' } }, { deletedAt: { exists: false } }] },
      depth: 0,
      limit: 100,
      overrideAccess: true,
    })
    candidate = pickCtaCandidate(result.docs as unknown as CtaDoc[], now)
  }
  if (!candidate?.applicationUrl) return null

  return (
    <aside className="cta-bar" aria-label="참여 신청 바로 가기">
      <p className="cta-bar-case">
        <span className="cta-bar-title">{candidate.title}</span>
      </p>
      <a className="cta-bar-link" href={candidate.applicationUrl} target="_blank" rel="noopener noreferrer">
        {settings?.mainCtaLabel || '참여 신청하기'}
      </a>
    </aside>
  )
}
