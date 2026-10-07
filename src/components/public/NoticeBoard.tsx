import { CATEGORY_LABELS } from '../../lawsuits/public'
import type { NoticeBoardFilters, NoticeBoardItem } from '../../notices/board'

export function NoticeBoard({ items, caseNumbers, hasUntagged, filters, page, pages }: {
  items: NoticeBoardItem[]
  caseNumbers: string[]
  hasUntagged: boolean
  filters: NoticeBoardFilters
  page: number
  pages: number
}) {
  const href = (nextPage: number) => {
    const params = new URLSearchParams()
    if (filters.caseNumber) params.set('caseNumber', filters.caseNumber)
    params.set('page', String(nextPage))
    return `/notices?${params.toString()}`
  }
  return (
    <section className="notice-board" aria-labelledby="notice-board-heading">
      <h1 id="notice-board-heading">공지사항</h1>
      <p className="notice-board-subtitle">전체 집단소송 사건의 공지사항을 한 곳에서 확인하세요. 사건번호(말머리)를 선택해 모아 볼 수 있습니다.</p>
      <form className="notice-board-filter" method="get" action="/notices">
        <label htmlFor="notice-case-number">사건번호 말머리</label>
        <select id="notice-case-number" name="caseNumber" defaultValue={filters.caseNumber ?? ''}>
          <option value="">전체</option>
          {filters.caseNumber && filters.caseNumber !== '__none__' && !caseNumbers.includes(filters.caseNumber) ? (
            <option value={filters.caseNumber}>{filters.caseNumber}</option>
          ) : null}
          {caseNumbers.map((caseNumber) => <option key={caseNumber} value={caseNumber}>{caseNumber}</option>)}
          {hasUntagged || filters.caseNumber === '__none__' ? <option value="__none__">말머리 없음</option> : null}
        </select>
        <button type="submit">적용</button>
      </form>
      <div className="notice-board-panel">
        {items.length > 0 ? items.map((item) => (
          <a key={item.slug} className="notice-board-row" href={`/notices/${encodeURIComponent(item.slug)}`}>
            <div className="notice-board-main">
              <span className="category-badge">{CATEGORY_LABELS[item.category ?? ''] ?? '기타'}</span>
              <div className="notice-board-title">
                {item.caseNumber ? <span className="notice-board-case-number">[{item.caseNumber}] </span> : null}
                {item.title}
                {item.isNew ? <span className="notice-board-new" aria-label="새 공지">N</span> : null}
              </div>
              <div className="notice-board-source">{item.lawsuitTitle}</div>
            </div>
            {item.publishedAt ? <time className="notice-board-date" dateTime={item.publishedAt}>{item.publishedAt.slice(0, 10).replaceAll('-', '.')}</time> : null}
          </a>
        )) : <p className="notice-board-empty">해당 말머리의 공지사항이 없습니다.</p>}
      </div>
      {pages > 1 ? (
        <nav className="pagination" aria-label="공지사항 목록 페이지">
          {page > 1 ? <a href={href(page - 1)}>이전</a> : null}
          <span aria-current="page">{page} / {pages}</span>
          {page < pages ? <a href={href(page + 1)}>다음</a> : null}
        </nav>
      ) : null}
    </section>
  )
}
