import Link from 'next/link'
import { CardImage } from './CardImage'
import { Stepper } from './Stepper'
import { lawsuitImage } from '../../lawsuits/images'
import { CATEGORY_LABELS, STATUS_LABELS, formatPeriod, type PublicLawsuitDoc } from '../../lawsuits/public'

const STATUS_CLASS: Record<string, string> = {
  recruiting: 'status-badge--recruiting',
  inProgress: 'status-badge--progress',
  recruitmentClosed: 'status-badge--closed',
  concluded: 'status-badge--concluded',
}

export function LawsuitCard({ lawsuit }: { lawsuit: PublicLawsuitDoc }) {
  const status = lawsuit.recruitmentStatus ?? 'recruiting'
  const period = formatPeriod(lawsuit)
  const image = lawsuitImage(lawsuit)
  const detail = `/case/${lawsuit.slug}`

  return (
    <article className="case-card">
      <div className="card-body">
        <div className="card-badges">
          <span className="category-badge">{CATEGORY_LABELS[lawsuit.category ?? ''] ?? '기타'}</span>
          <span className={`status-badge ${STATUS_CLASS[status] ?? ''}`}>{STATUS_LABELS[status] ?? status}</span>
        </div>
        <Link href={detail} className="card-image-link" aria-label={`${lawsuit.title} 상세 보기`}>
          <CardImage url={image.url} alt={image.alt} />
        </Link>
        <h2 className="card-title">
          <Link href={detail}>{lawsuit.title}</Link>
        </h2>
        {lawsuit.summary ? <p className="card-summary">{lawsuit.summary}</p> : null}
        {period ? <p className="card-period">접수기간 {period}</p> : null}
        <Stepper stage={lawsuit.stage} />
        <nav className="card-links" aria-label={`${lawsuit.title} 바로 가기`}>
          <Link href={detail}>소송안내</Link>
          <Link href={`${detail}#notices`}>공지사항</Link>
          <Link href={`${detail}#faq`}>자주하는 질문</Link>
        </nav>
      </div>
    </article>
  )
}
