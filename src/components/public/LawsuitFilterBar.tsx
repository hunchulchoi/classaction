import { CATEGORY_LABELS, CATEGORY_VALUES, STATUS_LABELS, STATUS_VALUES } from '../../lawsuits/public'

export function LawsuitFilterBar({ category, status }: { category?: string; status?: string }) {
  return (
    <form className="case-filters" method="get" role="search" aria-label="사건 필터">
      <label>
        <span className="filter-label">사건 유형</span>
        <select name="category" defaultValue={category ?? ''}>
          <option value="">전체</option>
          {CATEGORY_VALUES.map((value) => (
            <option key={value} value={value}>
              {CATEGORY_LABELS[value]}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="filter-label">모집 상태</span>
        <select name="status" defaultValue={status ?? ''}>
          <option value="">전체</option>
          {STATUS_VALUES.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
        </select>
      </label>
      <button type="submit">적용</button>
      {(category || status) && (
        <a className="filter-reset" href="/">
          초기화
        </a>
      )}
    </form>
  )
}
