import type { Metadata } from 'next'
import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { parseSearchParams, SEARCH_TYPES } from '@/search/query'
import { runSearch } from '@/search/run'
import { SiteFooter } from '@/components/public/SiteFooter'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: '검색 | 집단소송센터' }

const TYPE_LABELS: Record<string, string> = { lawsuit: '사건', notice: '공지', faq: 'FAQ' }

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = parseSearchParams(await searchParams)
  const payload = await getPayload({ config })
  const result = await runSearch(payload, params)
  const searched = params.q.trim().length > 0

  const pageHref = (page: number) => {
    const q = new URLSearchParams()
    if (params.q) q.set('q', params.q)
    if (params.type) q.set('type', params.type)
    q.set('page', String(page))
    return `/search?${q.toString()}`
  }

  return (
    <main className="home-shell" id="main-content">
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="집단소송센터 홈">
          법무법인 지향 <span>집단소송센터</span>
        </Link>
        <Link className="admin-link" href="/admin/login">관리자</Link>
      </header>
      <section className="intro search-intro" aria-labelledby="page-title">
        <h1 id="page-title">사건·공지·FAQ 검색</h1>
        <form className="search-form" method="get" role="search">
          <input type="search" name="q" defaultValue={params.q} placeholder="검색어를 입력하세요" aria-label="검색어" />
          <select name="type" defaultValue={params.type ?? ''} aria-label="유형">
            <option value="">전체</option>
            {SEARCH_TYPES.map((type) => (
              <option key={type} value={type}>
                {TYPE_LABELS[type]}
              </option>
            ))}
          </select>
          <button type="submit">검색</button>
        </form>
      </section>

      {result === undefined ? (
        <section className="empty-state" role="alert">
          <h2>검색을 일시적으로 사용할 수 없습니다</h2>
          <p>잠시 후 다시 시도해 주세요.</p>
        </section>
      ) : searched && result.items.length === 0 ? (
        <section className="empty-state">
          <h2>검색 결과가 없습니다</h2>
          <p>다른 검색어나 유형을 바꿔 보세요.</p>
        </section>
      ) : result.items.length > 0 ? (
        <>
          <ul className="search-results">
            {result.items.map((item) => (
              <li key={item.id} className="search-result">
                <a href={item.url}>
                  <span className={`result-type result-type--${item.type}`}>{TYPE_LABELS[item.type] ?? item.type}</span>
                  <strong>{item.title}</strong>
                  {item.summary ? <p>{item.summary}</p> : null}
                </a>
              </li>
            ))}
          </ul>
          <nav className="pagination" aria-label="검색 결과 페이지">
            {params.page > 1 ? <Link href={pageHref(params.page - 1)}>이전</Link> : null}
            <span>{params.page} 페이지</span>
            {result.hasNext ? <Link href={pageHref(params.page + 1)}>다음</Link> : null}
          </nav>
        </>
      ) : searched ? null : (
        <section className="empty-state">
          <h2>검색어를 입력해 주세요</h2>
          <p>사건 제목·공지·FAQ 내용에서 찾아드립니다.</p>
        </section>
      )}
      <SiteFooter />
    </main>
  )
}
