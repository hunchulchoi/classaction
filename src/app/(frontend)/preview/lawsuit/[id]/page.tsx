import { headers } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { loadCaseContext } from '@/lawsuits/detail'
import { CaseView, type CaseViewDoc } from '@/components/public/CaseView'
import { PreviewRefresh } from '@/components/public/PreviewRefresh'

export const dynamic = 'force-dynamic'

export const metadata = { robots: 'noindex,nofollow' }

/**
 * 로그인 직원 전용 사건 미리보기 (CMS-103).
 * 최신 초안 버전(draft:true)을 공개 템플릿 그대로 렌더한다.
 * 비인증 요청은 존재 여부를 노출하지 않도록 404로 응답한다.
 */
export default async function LawsuitPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) notFound()

  const doc = await payload
    .findByID({ collection: 'lawsuits', id, draft: true, depth: 1, overrideAccess: true })
    .catch(() => undefined)
  if (!doc || (doc as { deletedAt?: string | null }).deletedAt) notFound()

  const { faqItems, noticeItems } = await loadCaseContext(payload, doc.id, new Date())

  return (
    <main className="case-shell preview-shell" id="main-content">
      <PreviewRefresh />
      <CaseView doc={doc as CaseViewDoc} faqItems={faqItems} noticeItems={noticeItems} now={new Date()} preview />
      <p className="case-back">
        <Link href={`/admin/collections/lawsuits/${id}`}>← 편집 화면으로 돌아가기</Link>
      </p>
    </main>
  )
}
