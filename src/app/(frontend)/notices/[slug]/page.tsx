import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { SiteFooter } from '@/components/public/SiteFooter'
import config from '@/payload.config'
import { RichContent } from '@/components/RichContent'

export const dynamic = 'force-dynamic'

interface NoticeDoc {
  id: number
  title: string
  slug: string
  caseNumber?: string
  contentBlocks?: unknown
  lawsuit?: number | { slug?: string; title?: string; publicationStatus?: string; deletedAt?: string | null }
  publishedAt?: string
}

const parentPublic = (lawsuit: NoticeDoc['lawsuit']): boolean =>
  typeof lawsuit === 'object' && lawsuit !== null && lawsuit.publicationStatus === 'published' && !lawsuit.deletedAt

async function loadNotice(slug: string): Promise<NoticeDoc | undefined> {
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'notices',
    where: {
      and: [
        { slug: { equals: slug } },
        { publicationStatus: { equals: 'published' } },
        { deletedAt: { exists: false } },
      ],
    },
    depth: 1,
    limit: 1,
    overrideAccess: true,
  })
  const doc = result.docs[0] as NoticeDoc | undefined
  // 부모 사건이 비공개·삭제면 공지도 노출하지 않는다 (공지는 사건에 속한다).
  if (doc && doc.lawsuit != null && !parentPublic(doc.lawsuit)) return undefined
  return doc
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const doc = await loadNotice(slug)
  if (!doc) notFound()
  return { title: `${doc.title} | 사건 공지` }
}

export default async function NoticePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await loadNotice(slug)
  if (!doc) notFound()

  const lawsuit = typeof doc.lawsuit === 'object' && doc.lawsuit !== null ? doc.lawsuit : undefined
  const back = lawsuit?.slug ? `/case/${lawsuit.slug}#notices` : '/'

  return (
    <main className="case-shell" id="main-content">
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="집단소송센터 홈">
          법무법인 지향 <span>집단소송센터</span>
        </Link>
        <Link className="admin-link" href="/admin/login">관리자</Link>
      </header>
      <article className="case-section notice-article" aria-labelledby="notice-title">
        {doc.caseNumber ? <p className="notice-case-number">{doc.caseNumber}</p> : null}
        <h1 id="notice-title">{doc.title}</h1>
        {doc.publishedAt ? (
          <p className="card-period">게시 {doc.publishedAt.slice(0, 10).replaceAll('-', '.')}</p>
        ) : null}
        <RichContent doc={doc.contentBlocks} />
      </article>
      <p className="case-back">
        <Link href={back}>← {lawsuit?.title ? `${lawsuit.title} 공지로 돌아가기` : '사건 목록으로 돌아가기'}</Link>
      </p>
      <SiteFooter />
    </main>
  )
}
