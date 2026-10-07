import { getPayload } from 'payload'
import config from '@/payload.config'
import { DemoNotice } from './DemoNotice'

/**
 * 공통 법인 고지 푸터 (WEB-003).
 * 문구는 SiteSettings 글로벌에서만 관리 — 본문 편집·삭제와 무관하게 유지된다.
 */
export async function SiteFooter() {
  const payload = await getPayload({ config })
  const settings = (await payload.findGlobal({ slug: 'site-settings', overrideAccess: true }).catch(() => undefined)) as
    | { legalName?: string; representative?: string; address?: string; contactPhone?: string; businessNumber?: string; legalNote?: string }
    | undefined

  const items = [
    settings?.legalName,
    settings?.representative ? `대표변호사 ${settings.representative}` : undefined,
    settings?.address,
    settings?.contactPhone ? `대표전화 ${settings.contactPhone}` : undefined,
    settings?.businessNumber ? `사업자등록번호 ${settings.businessNumber}` : undefined,
  ].filter(Boolean)

  return (
    <footer className="site-footer">
      <DemoNotice placement="footer" />
      {items.length > 0 ? <p className="legal-line">{items.join(' · ')}</p> : null}
      {settings?.legalNote ? <p className="legal-note">{settings.legalNote}</p> : null}
      <p>{settings?.legalName ?? '법무법인 지향'} · 집단소송센터</p>
    </footer>
  )
}
