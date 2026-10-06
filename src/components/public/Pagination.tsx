import Link from 'next/link'

export function Pagination({ page, pages, filters }: { page: number; pages: number; filters: { category?: string; status?: string } }) {
  if (pages <= 1) return null
  const href = (p: number) => {
    const params = new URLSearchParams()
    if (filters.category) params.set('category', filters.category)
    if (filters.status) params.set('status', filters.status)
    params.set('page', String(p))
    return `/?${params.toString()}`
  }
  return (
    <nav className="pagination" aria-label="사건 목록 페이지">
      {page > 1 ? <Link href={href(page - 1)}>이전</Link> : null}
      <span aria-current="page">
        {page} / {pages}
      </span>
      {page < pages ? <Link href={href(page + 1)}>다음</Link> : null}
    </nav>
  )
}
