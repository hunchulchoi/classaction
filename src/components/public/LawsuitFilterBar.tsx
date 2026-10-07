import Link from 'next/link'
import { CATEGORY_LABELS, CATEGORY_VALUES, STATUS_LABELS } from '../../lawsuits/public'

export function LawsuitFilterBar({ category, status }: { category?: string; status?: string }) {
  const href = (nextStatus?: string) => {
    const params = new URLSearchParams()
    if (category) params.set('category', category)
    if (nextStatus) params.set('status', nextStatus)
    return params.size ? `/?${params}` : '/'
  }
  return (
    <div className="case-filters">
      <nav className="filter-row" aria-label="모집 상태 필터">
        {[undefined, 'recruiting', 'inProgress', 'recruitmentClosed', 'concluded'].map((value) => (
          <Link key={value ?? 'all'} className={`pill-btn${status === value ? ' active' : ''}`} href={href(value)} aria-current={status === value ? 'page' : undefined}>
            {value ? STATUS_LABELS[value] : '전체'}
          </Link>
        ))}
      </nav>
      <details className="category-filter">
        <summary>{category ? CATEGORY_LABELS[category] : '사건 유형'} <span aria-hidden="true">▾</span></summary>
        <nav className="category-filter-panel" aria-label="사건 유형 필터">
          {[undefined, ...CATEGORY_VALUES].map((value) => {
            const params = new URLSearchParams()
            if (value) params.set('category', value)
            if (status) params.set('status', status)
            return <Link key={value ?? 'all'} href={params.size ? `/?${params}` : '/'} aria-current={category === value ? 'page' : undefined}>{value ? CATEGORY_LABELS[value] : '전체 유형'}</Link>
          })}
        </nav>
      </details>
    </div>
  )
}
