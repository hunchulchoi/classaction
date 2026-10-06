import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { isCtaCandidate } from '@/recruitment/status'
import { publicNoticesWhere, toNoticeItem } from '@/notices/queries'
import { CATEGORY_LABELS, STATUS_LABELS, formatPeriod, publicLawsuitBySlugWhere, type PublicLawsuitDoc } from '@/lawsuits/public'
import { CardImage } from '@/components/public/CardImage'
import { Stepper } from '@/components/public/Stepper'
import { RichContent } from '@/components/RichContent'

export const dynamic = 'force-dynamic'

interface CaseDoc extends PublicLawsuitDoc {
  applicationUrl?: string
  showCTA?: boolean
  contentBlocks?: unknown
}

async function loadCase(slug: string): Promise<CaseDoc | undefined> {
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'lawsuits',
    where: publicLawsuitBySlugWhere(slug),
    depth: 1,
    limit: 1,
    overrideAccess: true,
  })
  return result.docs[0] as CaseDoc | undefined
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const doc = await loadCase(slug)
  if (!doc) notFound()
  return { title: `${doc.title} | 집단소송센터`, description: doc.summary }
}

export default async function CasePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await loadCase(slug)
  if (!doc) notFound()

  const payload = await getPayload({ config })
  const now = new Date()

  const noticeDocs = await payload.find({
    collection: 'notices',
    where: publicNoticesWhere(doc.id),
    sort: '-publishedAt',
    depth: 0,
    limit: 50,
    overrideAccess: true,
  })
  const noticeItems = noticeDocs.docs.map((n) => toNoticeItem(n, now))

  const faqDocs = await payload.find({
    collection: 'faqs',
    where: {
      and: [{ lawsuit: { equals: doc.id } }, { publicationStatus: { equals: 'published' } }, { deletedAt: { exists: false } }],
    },
    sort: 'sortOrder',
    depth: 0,
    limit: 50,
    overrideAccess: true,
  })
  const faqItems = faqDocs.docs.map((f) => ({ question: f.question as string, answer: f.answer }))

  const period = formatPeriod(doc)
  const status = doc.recruitmentStatus ?? 'recruiting'
  const image = typeof doc.featuredImage === 'object' && doc.featuredImage !== null ? doc.featuredImage : undefined
  const showApply = isCtaCandidate(doc, now) && doc.showCTA !== false && typeof doc.applicationUrl === 'string' && doc.applicationUrl !== ''
  const context = { faqItems, noticeItems }

  return (
    <main className="case-shell">
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="집단소송센터 홈">
          법무법인 지향 <span>집단소송센터</span>
        </Link>
        <Link className="admin-link" href="/admin/login">관리자</Link>
      </header>

      <section className="case-hero" aria-labelledby="case-title">
        <CardImage url={image?.url} alt={image?.alt} />
        <div className="case-hero-body">
          <div className="card-badges">
            <span className="category-badge">{CATEGORY_LABELS[doc.category ?? ''] ?? '기타'}</span>
            <span className={`status-badge status-badge--${status === 'inProgress' ? 'progress' : status === 'recruitmentClosed' ? 'closed' : status}`}>
              {STATUS_LABELS[status] ?? status}
            </span>
          </div>
          <h1 id="case-title">{doc.title}</h1>
          {doc.summary ? <p className="case-summary">{doc.summary}</p> : null}
          {period ? <p className="card-period">모집 기간 {period}</p> : null}
          <Stepper stage={doc.stage} />
          {showApply ? (
            <a className="cta-apply" href={doc.applicationUrl} target="_blank" rel="noopener noreferrer">
              소송 참여 신청
            </a>
          ) : null}
        </div>
      </section>

      <nav className="case-tabs" aria-label="사건 정보 섹션">
        <a href="#info">안내</a>
        <a href="#notices">공지</a>
        <a href="#faq">FAQ</a>
      </nav>

      <section id="info" className="case-section">
        <RichContent doc={doc.contentBlocks} context={context} />
      </section>

      <section id="notices" className="case-section" aria-labelledby="notices-title">
        <h2 id="notices-title">사건 공지</h2>
        {noticeItems.length === 0 ? (
          <p className="pb-empty">등록된 공지가 없습니다.</p>
        ) : (
          <ul className="pb-notice-list">
            {noticeItems.map((item) => (
              <li key={item.slug}>
                <a href={`/notices/${item.slug}`}>
                  {item.isNew ? <span className="pb-badge pb-badge--new">N</span> : null}
                  {item.title}
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="faq" className="case-section" aria-labelledby="faq-title">
        <h2 id="faq-title">자주 묻는 질문</h2>
        {faqItems.length === 0 ? (
          <p className="pb-empty">등록된 질문이 없습니다.</p>
        ) : (
          faqItems.map((item, i) => (
            <details key={i} className="pb-faq-item">
              <summary>{item.question}</summary>
              <div className="pb-faq-answer">
                <RichContent doc={item.answer} />
              </div>
            </details>
          ))
        )}
      </section>

      <p className="case-back">
        <Link href="/">← 사건 목록으로 돌아가기</Link>
      </p>
      <footer className="site-footer">법무법인 지향 · 집단소송센터</footer>
    </main>
  )
}
