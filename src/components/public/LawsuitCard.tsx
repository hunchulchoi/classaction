import Link from 'next/link'
import { CardImage } from './CardImage'
import { Stepper } from './Stepper'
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
  const image = typeof lawsuit.featuredImage === 'object' && lawsuit.featuredImage !== null ? lawsuit.featuredImage : undefined
  const detail = `/case/${lawsuit.slug}`

  return (
    <article className="case-card">
      <Link href={detail} className="card-image-link" aria-label={`${lawsuit.title} 상세 보기`}>
        <CardImage url={image?.url} alt={image?.alt} />
      </Link>
      <div className="card-body">
        <div className="card-badges">
          <span className="category-badge">{CATEGORY_LABELS[lawsuit.category ?? ''] ?? '기타'}</span>
          <span className={`status-badge ${STATUS_CLASS[status] ?? ''}`}>{STATUS_LABELS[status] ?? status}</span>
        </div>
        <h2 className="card-title">
          <Link href={detail}>{lawsuit.title}</Link>
        </h2>
        {lawsuit.summary ? <p className="card-summary">{lawsuit.summary}</p> : null}
        <Stepper stage={lawsuit.stage} />
        {period ? <p className="card-period">모집 기간 {period}</p> : null}
        <nav className="card-links" aria-label={`${lawsuit.title} 바로 가기`}>
          <Link href={detail}>사건 안내</Link>
          <Link href={`${detail}#notices`}>공지</Link>
          <Link href={`${detail}#faq`}>FAQ</Link>
        </nav>
      </div>
    </article>
  )
}
