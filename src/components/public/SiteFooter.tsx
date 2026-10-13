import { getPayload } from 'payload'
import config from '@/payload.config'
import { SiteFooterView } from './SiteFooterView'

/**
 * 공통 법인 고지 푸터 (WEB-003).
 * 데모 환경에서는 대표자명, 전화번호, 주소, 사업자번호가 마스킹 처리된다.
 */
export async function SiteFooter() {
  const payload = await getPayload({ config })
  const settings = (await payload.findGlobal({ slug: 'site-settings', overrideAccess: true }).catch(() => undefined)) as
    | {
        legalName?: string
        representative?: string
        address?: string
        contactPhone?: string
        businessNumber?: string
        legalNote?: string
      }
    | undefined

  return <SiteFooterView settings={settings} maskDemoData={true} />
}
