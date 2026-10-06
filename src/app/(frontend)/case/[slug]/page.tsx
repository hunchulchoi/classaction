import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { SiteFooter } from '@/components/public/SiteFooter'
import { CtaBar } from '@/components/public/CtaBar'
import config from '@/payload.config'
import { publicLawsuitBySlugWhere } from '@/lawsuits/public'
import { siteUrl } from '@/lawsuits/site'
import { loadCaseContext } from '@/lawsuits/detail'
import { CaseView, type CaseViewDoc } from '@/components/public/CaseView'

export const dynamic = 'force-dynamic'

async function loadCase(slug: string): Promise<CaseViewDoc | undefined> {
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'lawsuits',
    where: publicLawsuitBySlugWhere(slug),
    depth: 1,
    limit: 1,
    overrideAccess: true,
  })
  return result.docs[0] as CaseViewDoc | undefined
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const doc = await loadCase(slug)
  if (!doc) notFound()
  const image = typeof doc.featuredImage === 'object' && doc.featuredImage !== null ? doc.featuredImage : undefined
  const imageUrl = image?.url ? (image.url.startsWith('http') ? image.url : `${siteUrl()}${image.url}`) : undefined
  return {
    title: `${doc.title} | 집단소송센터`,
    description: doc.summary,
    alternates: { canonical: `${siteUrl()}/case/${slug}` },
    openGraph: {
      title: doc.title,
      description: doc.summary,
      type: 'article',
      url: `${siteUrl()}/case/${slug}`,
      images: imageUrl ? [{ url: imageUrl }] : undefined,
    },
  }
}

export default async function CasePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await loadCase(slug)
  if (!doc) notFound()

  const payload = await getPayload({ config })
  const { faqItems, noticeItems } = await loadCaseContext(payload, doc.id, new Date())

  return (
    <main className="case-shell" id="main-content">
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="집단소송센터 홈">
          법무법인 지향 <span>집단소송센터</span>
        </Link>
        <Link className="admin-link" href="/admin/login">관리자</Link>
      </header>
      <CaseView doc={doc} faqItems={faqItems} noticeItems={noticeItems} now={new Date()} />
      <CtaBar current={doc} />
      <p className="case-back">
        <Link href="/">← 사건 목록으로 돌아가기</Link>
      </p>
      <SiteFooter />
    </main>
  )
}
